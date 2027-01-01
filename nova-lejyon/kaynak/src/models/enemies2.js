// NOVA LEJYON v2 — 10 cinematic multi-phase bosses (ids b2_*), all ORIGINAL designs, Turkish texts.
// export const ENEMIES2 = { [id]: EnemyDef }, export function buildEnemy2(id) → Rig, export const BOSS2_IDS, BOSS2_FACTIONS
//
// Every rig is built from code (custom geometry: extruded blades/feathers, lathe robes, membranes, helix tubes,
// faceted crystals) directly in WORLD units (def.scale is 1 — do NOT scale again). Bones follow CONTRACT.md Rig
// (same mirror-pivot convention as humanoid.js / enemies.js) so the shared animator drives them; non-humanoids map
// bones to sensible pivots (serpent: spine chain + hood claws, walker/dragon: front legs = arms, hind legs = legs).
// All animated detail lives on child pivots pushed through rig.updaters (never writes bone rotations, so it
// never fights the animator). Static meshes are merged per pivot+material at build time (few draw calls).
// Extra rig API: rig.setPhase(1|2|3) (brighter glow, faster/bigger animated parts — ai/bosscine may call it),
// rig.bossMeta = { id, element, faction }.
import * as THREE from 'three';
import * as BGU from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as TX from './textures.js';

const PI = Math.PI, TAU = PI * 2, HALF = PI / 2;
const hash = (i) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ================================================================== data helpers */
// Telegraph. shape circle: radius; cone: radius + arc; line: length + width. at: 'self' | 'target'.
const tele = (shape, size, time, at = 'self', extra) => {
  const t = { shape, time, at };
  if (shape === 'circle') t.radius = size;
  else if (shape === 'cone') { t.radius = size; t.length = size; t.arc = extra || 60; }
  else { t.length = size; t.width = extra || 2; }
  return t;
};
// Skill-like object (same shape as v1 enemy skills + v2 element/status). phase: 1 always, 2 from 60 % hp, 3 from 30 % hp.
function sk(id, name, desc, cd, type, power, anim, fx, color, sfx, params, telegraph = null, phase = 1, extra = null) {
  const s = { id, name, desc, cd, type, power, anim, fx, color, sfx, params, phase };
  if (telegraph) s.telegraph = telegraph;
  if (power >= 4.5 || phase === 3) s.big = true; // hint for camera/bosscine (slow-mo, shake)
  if (extra) Object.assign(s, extra);
  return s;
}
// Boss def with phases computed from the skills' phase flags (add = skill ids unlocked in that phase).
function boss(d) {
  const ph = d.phaseInfo;
  d.phases = [0.6, 0.3].map((at, i) => {
    const n = i + 2, p = ph[i];
    return { at, phase: n, add: d.skills.filter((s) => s.phase === n).map((s) => s.id), speed: p.speed, cdMul: p.cdMul,
      summon: p.summon, text: p.text, line: p.line || (d.lines && d.lines['phase' + n]) || p.text, color: p.color || d.color };
  });
  delete d.phaseInfo;
  return { kind: 'boss', ai: 'boss', scale: 1, v2: true, ...d };
}

/** Villain factions used by the b2 bosses (ids align with enemies.js v2 ENEMY_FACTIONS where possible). */
export const BOSS2_FACTIONS = {
  zaman_muhafizlari: 'Zaman Muhafızları', demir_lejyon: 'Demir Lejyon', golge_tarikati: 'Gölge Tarikatı',
  bosluk_kultu: 'Boşluk Kültü', bocek_kovani: 'Böcek Kovanı', kizil_cete: 'Kızıl Çete', karanlik_konsey: 'Karanlık Konsey',
};

/* ================================================================== boss definitions */
export const ENEMIES2 = {
  // ------------------------------------------------------------ 1. time serpent
  b2_zaman_yilani: boss({
    id: 'b2_zaman_yilani', name: 'Çağyutan', bossTitle: 'Zaman Yılanı', faction: 'zaman_muhafizlari', element: 'time',
    desc: 'Kum saatlerinin içinden doğan, kendi kuyruğunu çağlar boyunca yutan dev yılan. Pullarının her biri kayıp bir anı saklar.',
    intro: 'Her saniyeniz benim midemde son bulacak, ölümlüler. Zaman açtır!',
    lines: { phase2: 'Geçmişiniz bile bana ait!', phase3: 'Çağlar çöküyor... ve ben hepsini yutacağım!', death: 'Zaman... beni de... unutuyor...' },
    voice: { pitch: 0.55, rate: 0.8 },
    base: { hp: 14400, atk: 162, def: 80, spd: 4.0 }, anim: 'heavy', color: '#4ae0d0', radius: 2.7,
    model: { body: 'beast', custom: 'b2_serpent', height: 8.6, colors: { primary: '#3b3324', secondary: '#9a7a40', accent: '#e8c46a', skin: '#1f1a14', glow: '#4ae0d0' } },
    attack: { dmg: 1.4, range: 5.5, arc: 70, anim: 'thrust', knock: 3, fx: 'time', sfx: 'hit_heavy' },
    skills: [
      sk('b2zy_kuyruk', 'Kuyruk Savuruşu', 'Halkalı kuyruğunu çevresinde savurup herkesi geri fırlatır.', 7, 'aoe', 2.8, 'spin', 'time', '#e8c46a', 'whoosh',
        { radius: 7, hits: 1 }, tele('circle', 7, 1.0, 'self')),
      sk('b2zy_zehir', 'Çağ Zehri', 'Ağzından zamanı ağırlaştıran turkuaz bir zehir bulutu püskürtür.', 8, 'cone', 3.0, 'roar', 'time', '#4ae0d0', 'water',
        { range: 9, arc: 50, hits: 3 }, tele('cone', 9, 1.1, 'self', 50), 1, { element: 'time', status: { id: 'slow', chance: 0.7, time: 3 } }),
      sk('b2zy_halka', 'Zaman Halkaları', 'Yere vurup ileri doğru genişleyen altın zaman halkaları yollar.', 9, 'shockwave', 3.2, 'slam', 'time', '#ffd77a', 'magic',
        { length: 16, width: 3, speed: 14 }, tele('line', 16, 1.1, 'self', 3)),
      sk('b2zy_dalis', 'Kumdan Fırlayış', 'Kumun altına dalar ve hedefin altından çenesi açık hâlde fırlar.', 12, 'leap', 3.8, 'leap', 'time', '#e8c46a', 'explosion',
        { dist: 14, radius: 6 }, tele('circle', 6, 1.3, 'target'), 2, { element: 'time' }),
      sk('b2zy_geri', 'Geri Sarma', 'Kendi zamanını birkaç saniye geri sarar; yaraları ve konumu eski hâline döner.', 24, 'time_rewind', 0, 'cast', 'time', '#a0fff4', 'magic',
        { seconds: 4 }, null, 2),
      sk('b2zy_durdur', 'Sonsuz An', 'Kum saatini durdurur; çevresindeki her şey bir anlığına donar.', 18, 'timestop', 1.8, 'roar', 'time', '#4ae0d0', 'magic',
        { radius: 9, duration: 2.2 }, tele('circle', 9, 1.5, 'self'), 3),
      sk('b2zy_kiyamet', 'Çağların Sonu', 'Gözlerinden arenayı yay çizerek tarayan dev bir zaman ışını yayar.', 16, 'beam_sweep', 5.2, 'beam', 'time', '#7af0e4', 'laser',
        { length: 18, width: 2.4, arc: 140, duration: 2.4 }, tele('cone', 18, 1.5, 'self', 140), 3, { element: 'time', status: { id: 'slow', chance: 1, time: 2 } }),
    ],
    phaseInfo: [
      { speed: 1.15, cdMul: 0.85, summon: { id: 'm_zaman', count: 3 }, text: 'Zaman kıvrılıyor; geçmiş geri dönüyor!', line: 'Geçmişiniz bile bana ait!' },
      { speed: 1.3, cdMul: 0.7, summon: { id: 'm_zaman', count: 2 }, text: 'Çağların sonu geldi!', line: 'Çağlar çöküyor!' },
    ],
  }),

  // ------------------------------------------------------------ 2. world-eating machine (four-legged grinder walker)
  b2_dunya_yiyen: boss({
    id: 'b2_dunya_yiyen', name: 'Öğütgeç', bossTitle: 'Dünya Yiyen Makine', faction: 'demir_lejyon', element: 'tech',
    desc: 'Demir Lejyon\'un gezegenleri çekirdeğine kadar öğütüp yakıta çeviren dört bacaklı yürüyen fabrikası. Ağzı dönen bir çarktır.',
    intro: 'Hedef gezegen tespit edildi. Öğütme işlemi başlıyor.',
    lines: { phase2: 'Fırın sıcaklığı kritik. Verim artırılıyor.', phase3: 'Bütün çekirdek yakıta çevrilecek!', death: 'Sistem... çöküşü... çark... duruyor...' },
    voice: { pitch: 0.4, rate: 0.85, robot: true },
    base: { hp: 16800, atk: 150, def: 102, spd: 3.2 }, anim: 'heavy', color: '#ff5a1a', radius: 2.8,
    model: { body: 'robot', custom: 'b2_walker', height: 7.2, colors: { primary: '#3b3f46', secondary: '#1b1d22', accent: '#c8792a', skin: '#5a4a3a', glow: '#ff5a1a' } },
    attack: { dmg: 1.45, range: 5, arc: 120, anim: 'smash', knock: 4, fx: 'tech', sfx: 'metal' },
    skills: [
      sk('b2dy_cark', 'Öğütücü Çark', 'Dönen ağzıyla önündekileri içine çekip dişlerinin arasında ezer.', 8, 'pull', 2.8, 'roar', 'tech', '#ff7a2a', 'metal',
        { range: 12, radius: 5 }, tele('cone', 12, 1.1, 'self', 70)),
      sk('b2dy_hurda', 'Hurda Yağmuru', 'Öğüttüğü gezegen parçalarını hedef alanına geri püskürtür.', 10, 'barrage', 3.0, 'shoot', 'fire', '#ffb02a', 'explosion',
        { count: 12, radius: 8, interval: 0.12 }, tele('circle', 8, 1.3, 'target')),
      sk('b2dy_adim', 'Sarsıntı Adımı', 'Ön bacaklarını yere indirip ileri yayılan bir sarsıntı dalgası yaratır.', 8, 'shockwave', 3.0, 'slam', 'physical', '#c8792a', 'hit_heavy',
        { length: 14, width: 4, speed: 12 }, tele('line', 14, 1.0, 'self', 4)),
      sk('b2dy_mayin', 'Çekirdek Mayınları', 'Arkasına kızgın çekirdek parçalarından oluşan mayınlar bırakır.', 14, 'mine', 2.6, 'summon', 'fire', '#ff5a1a', 'explosion',
        { count: 6, radius: 3, arm: 1.0 }, null, 2, { element: 'fire', status: { id: 'burn', chance: 0.8, time: 4 } }),
      sk('b2dy_isin', 'Erime Işını', 'Fırın kalbini doldurur ve her şeyi eriten kalın bir ışın ateşler.', 13, 'charge_shot', 4.2, 'beam', 'fire', '#ff3a00', 'laser',
        { charge: 1.2, width: 3, length: 20 }, tele('line', 20, 1.4, 'self', 3), 2, { element: 'fire' }),
      sk('b2dy_yutma', 'Gezegen Yutma', 'Çarkını sonuna kadar açıp çevresindeki her şeyi devasa bir girdapla yutar.', 17, 'vortex', 4.0, 'roar', 'void', '#ff7a2a', 'void',
        { radius: 9, duration: 4, pull: 7 }, tele('circle', 9, 1.4, 'self'), 3),
      sk('b2dy_firin', 'Fırın Patlaması', 'Aşırı ısınan çekirdeğini iki dalga hâlinde dışarı patlatır.', 20, 'aoe', 5.5, 'roar', 'fire', '#ff2a00', 'explosion',
        { radius: 12, hits: 2, interval: 0.4 }, tele('circle', 12, 1.6, 'self'), 3, { element: 'fire', status: { id: 'burn', chance: 1, time: 4 } }),
    ],
    phaseInfo: [
      { speed: 1.1, cdMul: 0.85, summon: { id: 'm_drone', count: 3 }, text: 'Fırın kritik sıcaklıkta! Drone filosu kalkıyor!' },
      { speed: 1.25, cdMul: 0.7, summon: { id: 'm_robot', count: 3 }, text: 'Çekirdek açıldı: gezegen yutma modu!' },
    ],
  }),

  // ------------------------------------------------------------ 3. mirror-dark version of the team leader (Sancak)
  b2_kara_sancak: boss({
    id: 'b2_kara_sancak', name: 'Kara Sancak', bossTitle: 'Ayna Evrenin Lideri', faction: 'golge_tarikati', element: 'shadow',
    desc: 'Kırık bir ayna evrende takımını kaybedip karanlığa yemin eden liderin yansıması. Sancağı artık ışık değil, gölge saçıyor.',
    intro: 'Bana bakın: kaybettiğiniz gün olacağınız şey benim. Diz çökün!',
    lines: { phase2: 'Yansımalarım sizi tanıyor... her zaafınızı!', phase3: 'Ayna kırıldı. Artık hiçbirimiz geri dönemeyiz!', death: 'Belki... sizin evreninizde... başarırım...' },
    voice: { pitch: 0.8, rate: 0.95 },
    base: { hp: 13200, atk: 172, def: 84, spd: 4.6 }, anim: 'swords', color: '#c03cff', radius: 1.6,
    model: { body: 'athletic', custom: 'b2_dark_leader', height: 5.4, colors: { primary: '#26212f', secondary: '#3a2f4d', accent: '#9a8aaa', skin: '#4a4052', glow: '#c03cff' } },
    attack: { dmg: 1.35, range: 4.4, arc: 60, anim: 'thrust', knock: 2.5, fx: 'shadow', sfx: 'slash' },
    skills: [
      sk('b2ks_hucum', 'Kara Sancak Hücumu', 'Sancağını öne doğrultup yolundaki her şeyi delip geçen bir hücuma kalkar.', 7, 'dash', 2.8, 'dash', 'shadow', '#c03cff', 'dash',
        { dist: 12, width: 2.6 }, tele('line', 12, 0.9, 'self', 2.6)),
      sk('b2ks_ayna', 'Ayna Kırığı', 'Hedefler arasında sekerek kesen keskin bir ayna parçası fırlatır.', 8, 'ricochet', 2.6, 'shoot', 'shadow', '#d9c8ff', 'crystal',
        { bounces: 5, speed: 18 }, tele('line', 14, 0.9, 'self', 1.4), 1, { status: { id: 'bleed', chance: 0.5, time: 4 } }),
      sk('b2ks_sancak', 'Gölge Sancağı', 'Sancağını yere diker; çevresi takımı zayıflatan bir gölgeyle kaplanır.', 11, 'zone', 2.6, 'slam', 'shadow', '#8a3cff', 'void',
        { radius: 6, duration: 6, ticks: 12, slow: 0.35 }, tele('circle', 6, 1.1, 'target'), 1, { element: 'shadow', status: { id: 'weaken', chance: 0.8, time: 5 } }),
      sk('b2ks_ikiz', 'Ayna İkizleri', 'Kırık aynalardan kendi karanlık yansımalarını çağırır.', 20, 'clone', 1.4, 'summon', 'shadow', '#c03cff', 'void',
        { count: 2, duration: 14 }, null, 2),
      sk('b2ks_yansima', 'Yansıma Duruşu', 'Etrafını ayna kalkanlarıyla sarar; aldığı hasarın yarısını geri yansıtır.', 18, 'reflect', 0, 'roar', 'crystal', '#e0d0ff', 'shield',
        { duration: 3, frac: 0.5 }, null, 2),
      sk('b2ks_yemin', 'Karanlık Yemin', 'Sancağını kaldırıp çevresindeki herkesin canını kendine çeker.', 16, 'drain', 3.4, 'cast', 'shadow', '#a02cff', 'void',
        { radius: 7, duration: 3, lifesteal: 0.5 }, tele('circle', 7, 1.2, 'self'), 3),
      sk('b2ks_kiyamet', 'Kırık Ayna Kıyameti', 'Aynalardan aynalara ışınlanarak art arda altı kez saldırır.', 18, 'blink_strike', 5.0, 'dash', 'shadow', '#ffffff', 'slash',
        { hits: 6, range: 10 }, tele('circle', 10, 1.4, 'self'), 3),
    ],
    phaseInfo: [
      { speed: 1.15, cdMul: 0.85, summon: { id: 'm_golge', count: 3 }, text: 'Yansımalar çoğalıyor!' },
      { speed: 1.3, cdMul: 0.7, summon: { id: 'm_golge', count: 3 }, text: 'Ayna paramparça oldu!' },
    ],
  }),

  // ------------------------------------------------------------ 4. void titan
  b2_bosluk_titani: boss({
    id: 'b2_bosluk_titani', name: 'Hiçdev', bossTitle: 'Boşluk Titanı', faction: 'bosluk_kultu', element: 'void',
    desc: 'Evrenler arasındaki boşluktan yontulmuş obsidyen dev. Göğsündeki delik, yuttuğu yıldızların sessizliğini taşır.',
    intro: 'Sesiniz... ışığınız... hepsi benim sessizliğimde kaybolacak.',
    lines: { phase2: 'Boşluk büyüyor. Kaçacak yer kalmadı.', phase3: 'Hiçlik... geri döndü!', death: 'Sonunda... sessizlik...' },
    voice: { pitch: 0.35, rate: 0.7 },
    base: { hp: 16200, atk: 168, def: 92, spd: 3.3 }, anim: 'heavy', color: '#9a5bff', radius: 2.6,
    model: { body: 'giant', custom: 'b2_void_titan', height: 9.8, colors: { primary: '#15121c', secondary: '#05040a', accent: '#3a3350', skin: '#1c1826', glow: '#9a5bff' } },
    attack: { dmg: 1.5, range: 6, arc: 110, anim: 'smash', knock: 4.5, fx: 'void', sfx: 'hit_heavy' },
    skills: [
      sk('b2bt_yumruk', 'Boşluk Yumruğu', 'İki yumruğunu yere indirir; zemin hiçliğe çöker.', 7, 'aoe', 3.0, 'slam', 'void', '#9a5bff', 'hit_heavy',
        { radius: 7, hits: 1 }, tele('circle', 7, 1.1, 'self')),
      sk('b2bt_yarik', 'Yarık Çizgisi', 'Önüne uzanan bir çizgide yerden obsidyen dikenler fışkırtır.', 9, 'ground_spike', 3.2, 'slam', 'void', '#6a3cff', 'crystal',
        { count: 9, length: 16 }, tele('line', 16, 1.1, 'self', 3)),
      sk('b2bt_kure', 'Hiçlik Küreleri', 'Etrafında dönen ve değdiği her şeyi aşındıran boşluk küreleri yaratır.', 12, 'orbit', 2.6, 'cast', 'void', '#b88bff', 'void',
        { count: 5, radius: 6, duration: 6 }, tele('circle', 6, 0.9, 'self')),
      sk('b2bt_delik', 'Kara Delik Avucu', 'Avucunda bir kara delik açıp hedefin üzerine bırakır.', 14, 'vortex', 3.8, 'cast', 'void', '#6a3cff', 'void',
        { radius: 8, duration: 4, pull: 6 }, tele('circle', 8, 1.3, 'target'), 2, { element: 'void' }),
      sk('b2bt_yagmur', 'Yokluk Yağmuru', 'Gökyüzünde yarıklar açılır; hedef alanına boşluk parçaları yağar.', 13, 'rain', 3.6, 'roar', 'void', '#9a5bff', 'void',
        { radius: 10, count: 16, duration: 3 }, tele('circle', 10, 1.4, 'target'), 2),
      sk('b2bt_firlat', 'Titan Fırlatışı', 'Yeri yukarı doğru koparır; çevresindekiler havaya savrulur.', 15, 'air_launch', 3.4, 'slam', 'physical', '#ffffff', 'explosion',
        { radius: 8, height: 6 }, tele('circle', 8, 1.3, 'self'), 3),
      sk('b2bt_sonsuz', 'Sonsuz Boşluk', 'Göğsündeki delikten her şeyi silen bir hiçlik ışını salar.', 18, 'beam', 5.6, 'beam', 'void', '#d0b0ff', 'laser',
        { length: 22, width: 3, duration: 2.4, ticks: 10 }, tele('line', 22, 1.5, 'self', 3), 3, { element: 'void', status: { id: 'silence', chance: 0.6, time: 2 } }),
    ],
    phaseInfo: [
      { speed: 1.1, cdMul: 0.85, summon: { id: 'm_golge', count: 3 }, text: 'Boşluk büyüyor!' },
      { speed: 1.25, cdMul: 0.7, summon: { id: 'm_kristal', count: 2 }, text: 'Titan hiçliğe uyanıyor!' },
    ],
  }),

  // ------------------------------------------------------------ 5. hive empress
  b2_kovan_imparatorice: boss({
    id: 'b2_kovan_imparatorice', name: 'Vızırana', bossTitle: 'Kovan İmparatoriçesi', faction: 'bocek_kovani', element: 'poison',
    desc: 'Bütün kovan gezegenlerinin tek hükümdarı; kehribar kabuklu, tırpan kollu, dört kanatlı imparatoriçe. Karnında milyonlarca yumurta taşır.',
    intro: 'Kovanım aç ve siz... tam zamanında geldiniz.',
    lines: { phase2: 'Kanatlanın çocuklarım! Gökyüzü bizim!', phase3: 'Bütün kovan, bana güç verin!', death: 'Kovan... yaşayacak... ben olmasam da...' },
    voice: { pitch: 1.35, rate: 1.1 },
    base: { hp: 13800, atk: 156, def: 82, spd: 4.4 }, anim: 'heavy', color: '#b6ff3a', radius: 2.4,
    model: { body: 'beast', custom: 'b2_empress', height: 6.6, colors: { primary: '#1e1a12', secondary: '#c9921e', accent: '#f0d060', skin: '#3a2a14', glow: '#b6ff3a' } },
    attack: { dmg: 1.35, range: 5, arc: 120, anim: 'slash', knock: 2, fx: 'nature', sfx: 'slash' },
    skills: [
      sk('b2ki_mantis', 'Mantis Kesiği', 'Tırpan kollarıyla önündeki geniş alanı iki kez biçer.', 6, 'cone', 2.6, 'spin', 'nature', '#f0d060', 'slash',
        { range: 6.5, arc: 120, hits: 2 }, tele('cone', 6.5, 0.9, 'self', 120), 1, { status: { id: 'bleed', chance: 0.4, time: 4 } }),
      sk('b2ki_ok', 'Zehir Okları', 'Karnındaki iğnelerden yelpaze şeklinde zehirli oklar fırlatır.', 8, 'projectile', 2.6, 'shoot', 'nature', '#b6ff3a', 'shoot',
        { count: 7, spread: 70, speed: 16, kind: 'arrow' }, tele('cone', 14, 0.9, 'self', 70), 1, { element: 'poison', status: { id: 'poison', chance: 0.7, time: 5 } }),
      sk('b2ki_yumurta', 'Yumurta Tuzakları', 'Çevreye dokununca patlayan kehribar yumurtalar bırakır.', 12, 'mine', 2.4, 'summon', 'nature', '#c9921e', 'water',
        { count: 5, radius: 3, arm: 1.2 }, null, 1, { element: 'poison' }),
      sk('b2ki_dalis', 'Kovan Dalışı', 'Dört kanadıyla havalanır ve hedefin üstüne iğnesiyle dalar.', 13, 'fly_dive', 3.8, 'leap', 'nature', '#f0d060', 'whoosh',
        { height: 8, radius: 6 }, tele('circle', 6, 1.3, 'target'), 2),
      sk('b2ki_parazit', 'Parazit İşareti', 'Hedefe bir parazit yerleştirir; süre dolunca içten patlar.', 15, 'mark', 3.0, 'cast', 'nature', '#7aff2a', 'magic',
        { duration: 6, detonate: 2.5 }, null, 2, { element: 'poison', status: { id: 'mark', chance: 1, time: 6 } }),
      sk('b2ki_asit', 'Asit Sağanağı', 'Kanatlarını çırparak hedef alanına yakıcı asit yağdırır.', 14, 'rain', 3.8, 'roar', 'nature', '#c8ff3a', 'water',
        { radius: 9, count: 18, duration: 3 }, tele('circle', 9, 1.4, 'target'), 3, { element: 'poison', status: { id: 'poison', chance: 0.6, time: 4 } }),
      sk('b2ki_ciglik', 'İmparatoriçe Çığlığı', 'Kovanı uyandıran, kulakları sağır eden üç dalgalı bir çığlık atar.', 18, 'aoe', 5.0, 'roar', 'sound', '#f0ff9a', 'sonic',
        { radius: 10, hits: 3, interval: 0.35 }, tele('circle', 10, 1.5, 'self'), 3, { element: 'sound', status: { id: 'stun', chance: 0.35, time: 1 } }),
    ],
    phaseInfo: [
      { speed: 1.15, cdMul: 0.85, summon: { id: 'm_bocek', count: 4 }, text: 'Kovan kanatlanıyor!' },
      { speed: 1.3, cdMul: 0.7, summon: { id: 'm_bocek', count: 3 }, text: 'İmparatoriçe çılgına döndü!' },
    ],
  }),

  // ------------------------------------------------------------ 6. storm colossus
  b2_firtina_devi: boss({
    id: 'b2_firtina_devi', name: 'Tufan', bossTitle: 'Fırtına Devi', faction: 'kizil_cete', element: 'lightning',
    desc: 'Kızıl Çete\'nin çaldığı hava makinesinden taşan fırtınanın kendisi; belden aşağısı dönen bir hortum, gövdesi yıldırımla kaynaşmış kaya.',
    intro: 'Gökyüzü benim sesim! Duyun ve dağılın!',
    lines: { phase2: 'Rüzgâr dönüyor, sizi de alıp götürecek!', phase3: 'TUFAN KOPUYOR!', death: 'Bulutlar... dağılıyor...' },
    voice: { pitch: 0.45, rate: 0.9 },
    base: { hp: 15600, atk: 176, def: 86, spd: 3.6 }, anim: 'heavy', color: '#7fe0ff', radius: 2.6,
    model: { body: 'giant', custom: 'b2_storm', height: 11, colors: { primary: '#3c4656', secondary: '#232a35', accent: '#9fb4cc', skin: '#556070', glow: '#7fe0ff' } },
    attack: { dmg: 1.45, range: 6, arc: 110, anim: 'smash', knock: 4, fx: 'lightning', sfx: 'thunder' },
    skills: [
      sk('b2fd_zincir', 'Yıldırım Zinciri', 'Hedefe bir yıldırım indirir; şimşek yakındaki herkese sıçrar.', 7, 'chain', 2.8, 'cast', 'lightning', '#7fe0ff', 'thunder',
        { jumps: 5, range: 8, decay: 0.8 }, tele('circle', 3, 0.9, 'target'), 1, { element: 'lightning', status: { id: 'shock', chance: 0.6, time: 3 } }),
      sk('b2fd_kasirga', 'Kasırga Kolu', 'Hortumunu hızlandırıp ilerlerken çevresini öğüten bir kasırgaya dönüşür.', 10, 'whirl', 3.0, 'spin', 'physical', '#c8d8e8', 'whoosh',
        { radius: 7, duration: 3, move: 3 }, tele('circle', 7, 1.0, 'self')),
      sk('b2fd_gok', 'Gök Gürültüsü', 'Bulutlarından arenaya art arda yıldırımlar indirir.', 11, 'storm', 3.4, 'roar', 'lightning', '#bff4ff', 'thunder',
        { radius: 11, strikes: 12, interval: 0.18 }, tele('circle', 11, 1.3, 'self'), 1, { element: 'lightning' }),
      sk('b2fd_duvar', 'Fırtına Duvarı', 'Önüne geçilmez bir rüzgâr ve şimşek duvarı örer.', 15, 'wall', 2.4, 'cast', 'lightning', '#7fe0ff', 'thunder',
        { length: 14, duration: 6 }, tele('line', 14, 1.0, 'self', 2), 2),
      sk('b2fd_mizrak', 'Şimşek Mızrağı', 'Elinde bir şimşek mızrağı biriktirip arenayı boydan boya deler.', 13, 'charge_shot', 4.4, 'beam', 'lightning', '#ffffff', 'laser',
        { charge: 1.0, width: 2.4, length: 22 }, tele('line', 22, 1.3, 'self', 2.4), 2, { element: 'lightning', status: { id: 'shock', chance: 1, time: 3 } }),
      sk('b2fd_tufan', 'Tufan Yağmuru', 'Hedef alanına buz gibi bir sağanak boşaltır; ıslanan şimşeği çeker.', 15, 'rain', 3.6, 'roar', 'water', '#6ab0ff', 'water',
        { radius: 12, count: 22, duration: 3.5 }, tele('circle', 12, 1.4, 'target'), 3, { element: 'water', status: { id: 'wet', chance: 1, time: 6 } }),
      sk('b2fd_ofke', 'Göğün Öfkesi', 'Bütün fırtınayı tek bir ışına toplayıp önündeki yarım daireyi tarar.', 18, 'beam_sweep', 5.4, 'beam', 'lightning', '#e0faff', 'thunder',
        { length: 20, width: 2.6, arc: 180, duration: 2.6 }, tele('cone', 20, 1.6, 'self', 180), 3, { element: 'lightning' }),
    ],
    phaseInfo: [
      { speed: 1.1, cdMul: 0.85, summon: { id: 'm_drone', count: 3 }, text: 'Rüzgâr yön değiştiriyor!' },
      { speed: 1.25, cdMul: 0.7, summon: { id: 'm_drone', count: 3 }, text: 'Tufan koptu!' },
    ],
  }),

  // ------------------------------------------------------------ 7. crystal dragon
  b2_kristal_ejder: boss({
    id: 'b2_kristal_ejder', name: 'Prizmora', bossTitle: 'Kristal Ejder', faction: 'karanlik_konsey', element: 'crystal',
    desc: 'Karanlık Konsey\'in kristal gezegenden uyandırdığı prizma kanatlı ejder. Kanatlarından geçen ışık bin parçaya bölünür.',
    intro: 'Işığınızı kırar, bin parçasıyla sizi delerim.',
    lines: { phase2: 'Kanatlarım parlıyor... gözlerinizi kapatın!', phase3: 'Bütün ışık bana ait!', death: 'Kristalim... çatlıyor...' },
    voice: { pitch: 0.6, rate: 0.85 },
    base: { hp: 15000, atk: 165, def: 96, spd: 4.2 }, anim: 'heavy', color: '#7fe8ff', radius: 2.6,
    model: { body: 'beast', custom: 'b2_crystal_dragon', height: 7.2, colors: { primary: '#3d4a6b', secondary: '#1e2438', accent: '#7fe8ff', skin: '#2a3350', glow: '#e0f8ff' } },
    attack: { dmg: 1.4, range: 5.5, arc: 100, anim: 'slash', knock: 3, fx: 'crystal', sfx: 'crystal' },
    skills: [
      sk('b2ke_nefes', 'Prizma Nefesi', 'Ağzından yedi renge bölünen yakıcı bir ışık nefesi püskürtür.', 8, 'cone', 3.2, 'roar', 'light', '#e0f8ff', 'laser',
        { range: 11, arc: 45, hits: 4 }, tele('cone', 11, 1.1, 'self', 45), 1, { element: 'light' }),
      sk('b2ke_pul', 'Elmas Pullar', 'Pullarını silkeleyip delici kristal bıçaklar saçar.', 9, 'projectile', 2.8, 'shoot', 'crystal', '#7fe8ff', 'crystal',
        { count: 9, spread: 80, speed: 18, pierce: true, kind: 'blade' }, tele('cone', 14, 0.9, 'self', 80), 1, { element: 'crystal', status: { id: 'bleed', chance: 0.4, time: 3 } }),
      sk('b2ke_sutun', 'Kristal Sütunlar', 'Pençesini yere geçirip önüne doğru sivri kristal sütunlar büyütür.', 10, 'ground_spike', 3.0, 'slam', 'crystal', '#d68bff', 'crystal',
        { count: 8, length: 14 }, tele('line', 14, 1.1, 'self', 3)),
      sk('b2ke_kanat', 'Kanat Fırtınası', 'Prizma kanatlarını çırpıp çevresine üç dalga kristal toz savurur.', 12, 'aoe', 3.4, 'spin', 'crystal', '#7fe8ff', 'whoosh',
        { radius: 8, hits: 3, interval: 0.3 }, tele('circle', 8, 1.2, 'self'), 2),
      sk('b2ke_dalis', 'Ejder Dalışı', 'Göğe yükselip hedefin üzerine bir kristal göktaşı gibi çakılır.', 14, 'fly_dive', 4.2, 'leap', 'crystal', '#ffffff', 'explosion',
        { height: 10, radius: 7 }, tele('circle', 7, 1.4, 'target'), 2),
      sk('b2ke_kafes', 'Kristal Kafes', 'Kaçış yollarını kesen uzun bir kristal duvar yükseltir.', 16, 'wall', 2.2, 'slam', 'crystal', '#d68bff', 'crystal',
        { length: 16, duration: 7 }, tele('line', 16, 1.0, 'self', 2), 3),
      sk('b2ke_kirilma', 'Kırılma Işını', 'Göğsündeki prizmadan arenayı yay çizerek tarayan bir gökkuşağı ışını yayar.', 17, 'beam_sweep', 5.4, 'beam', 'light', '#ffffff', 'laser',
        { length: 20, width: 2.4, arc: 120, duration: 2.2 }, tele('cone', 20, 1.5, 'self', 120), 3, { element: 'light' }),
    ],
    phaseInfo: [
      { speed: 1.15, cdMul: 0.85, summon: { id: 'm_kristal', count: 3 }, text: 'Prizma kanatlar parlıyor!' },
      { speed: 1.3, cdMul: 0.7, summon: { id: 'm_kristal', count: 2 }, text: 'Ejder kalbi kırılma noktasında!' },
    ],
  }),

  // ------------------------------------------------------------ 8. dimensional jester
  b2_boyut_soytari: boss({
    id: 'b2_boyut_soytari', name: 'Kahkahan', bossTitle: 'Boyutlar Soytarısı', faction: 'kizil_cete', element: 'chaos',
    desc: 'Boyutlar arasında bir sirk kurmuş, iki yüzlü maskeli soytarı. Her şakası bir gerçekliği ters yüz eder.',
    intro: 'Hoş geldiniz, hoş geldiniz! Bu gösteride seyirci yok... sadece kurban var!',
    lines: { phase2: 'Perde arası! İkizlerim sahnede!', phase3: 'Son perde! Kimse alkışlamadan çıkamaz!', death: 'Ha... ha... şaka... bendeymiş...' },
    voice: { pitch: 1.5, rate: 1.2 },
    base: { hp: 12000, atk: 180, def: 74, spd: 5.0 }, anim: 'acrobat', color: '#ff3cd2', radius: 1.4,
    model: { body: 'slim', custom: 'b2_jester', height: 5.1, colors: { primary: '#2a0f3a', secondary: '#e8e0d0', accent: '#ffd23c', skin: '#f4efe6', glow: '#ff3cd2' } },
    attack: { dmg: 1.2, range: 10, arc: 0, anim: 'shoot', proj: { speed: 18, color: '#ff3cd2', size: 0.35, kind: 'blade' }, knock: 1, fx: 'chaos', sfx: 'whoosh' },
    skills: [
      sk('b2bs_kart', 'Kart Yelpazesi', 'Yelpaze gibi açtığı jilet keskinliğindeki kartları fırlatır.', 6, 'projectile', 2.4, 'shoot', 'chaos', '#ff3cd2', 'whoosh',
        { count: 5, spread: 50, speed: 20, kind: 'blade' }, tele('cone', 14, 0.9, 'self', 50)),
      sk('b2bs_portal', 'Portal Şakası', 'Hedefin etrafında portallar açar; içlerinden bıçaklar uçar.', 10, 'portal', 2.8, 'cast', 'chaos', '#29e0ff', 'magic',
        { dist: 10, count: 3 }, tele('circle', 4, 1.0, 'target')),
      sk('b2bs_zar', 'Zar Atışı', 'Zarlarını atar ve rastgele noktalardan ışınlanarak dört kez saldırır.', 9, 'blink_strike', 3.0, 'dash', 'chaos', '#ffd23c', 'slash',
        { hits: 4, range: 9 }, tele('circle', 9, 1.0, 'self'), 1, { element: 'chaos' }),
      sk('b2bs_ikiz', 'Gülen İkizler', 'Sahneye üç tane kahkaha atan kopyasını çıkarır.', 18, 'clone', 1.2, 'summon', 'chaos', '#ff3cd2', 'magic',
        { count: 3, duration: 12 }, null, 2),
      sk('b2bs_seken', 'Sekerek Kahkaha', 'Hedefler arasında altı kez seken gülen bir küre fırlatır.', 11, 'ricochet', 3.2, 'shoot', 'chaos', '#ffd23c', 'sonic',
        { bounces: 6, speed: 16 }, tele('line', 14, 0.9, 'self', 1.4), 2, { status: { id: 'silence', chance: 0.4, time: 2 } }),
      sk('b2bs_sirk', 'Boyut Sirki', 'Hedefin altında her şeyi çeken dönen bir sirk portalı açar.', 15, 'vortex', 3.8, 'cast', 'chaos', '#29e0ff', 'void',
        { radius: 7, duration: 3.5, pull: 5 }, tele('circle', 7, 1.3, 'target'), 3),
      sk('b2bs_perde', 'Son Perde', 'Gökyüzünden kart, zar ve konfeti bombası yağdırır.', 17, 'barrage', 5.0, 'roar', 'chaos', '#ff3cd2', 'explosion',
        { count: 16, radius: 9, interval: 0.1 }, tele('circle', 9, 1.4, 'target'), 3, { element: 'chaos' }),
    ],
    phaseInfo: [
      { speed: 1.15, cdMul: 0.8, summon: { id: 'm_golge', count: 3 }, text: 'Perde arası bitti, ikizler sahnede!' },
      { speed: 1.35, cdMul: 0.65, summon: { id: 'm_drone', count: 3 }, text: 'Son perde başlıyor!' },
    ],
  }),

  // ------------------------------------------------------------ 9. fallen sky-warrior
  b2_dusmus_savasci: boss({
    id: 'b2_dusmus_savasci', name: 'Kırıkkanat', bossTitle: 'Düşmüş Gök Savaşçısı', faction: 'golge_tarikati', element: 'light',
    desc: 'Bir zamanlar göğün kapılarını koruyan kanatlı savaşçı. Konsey\'e yenik düşünce bir kanadı kırıldı, halesi çatladı; ışığı artık acıyla yanıyor.',
    intro: 'Ben de bir zamanlar sizin gibi kahramandım. Gökyüzü beni terk etti... şimdi sıra sizde.',
    lines: { phase2: 'Kırık kanatla da uçabilirim!', phase3: 'Son ışığım sizi de yakacak!', death: 'Gökyüzü... beni... affet...' },
    voice: { pitch: 0.85, rate: 0.9 },
    base: { hp: 13800, atk: 175, def: 88, spd: 4.5 }, anim: 'swords', color: '#ffd87a', radius: 1.7,
    model: { body: 'athletic', custom: 'b2_fallen', height: 5.8, colors: { primary: '#d8d2c0', secondary: '#5a5040', accent: '#c9a34a', skin: '#b8a890', glow: '#ffd87a' } },
    attack: { dmg: 1.4, range: 4.6, arc: 110, anim: 'slash', knock: 2.5, fx: 'light', sfx: 'slash' },
    skills: [
      sk('b2ds_dusus', 'Düşüş Kılıcı', 'Havaya sıçrayıp kılıcıyla hedefin üstüne ışık gibi iner.', 8, 'leap', 3.0, 'leap', 'light', '#ffd87a', 'explosion',
        { dist: 12, radius: 5 }, tele('circle', 5, 1.1, 'target')),
      sk('b2ds_yargi', 'Yargı Dalgası', 'Kılıcını yere sürterek ileri koşan bir ışık dalgası yollar.', 8, 'shockwave', 2.8, 'slam', 'light', '#fff0b0', 'slash',
        { length: 14, width: 3, speed: 15 }, tele('line', 14, 1.0, 'self', 3)),
      sk('b2ds_tuy', 'Tüy Bıçakları', 'Sağlam kanadından keskin tüylerini yelpaze gibi fırlatır.', 9, 'projectile', 2.6, 'shoot', 'light', '#ffffff', 'whoosh',
        { count: 8, spread: 90, speed: 18, kind: 'blade' }, tele('cone', 14, 0.9, 'self', 90), 1, { status: { id: 'bleed', chance: 0.4, time: 4 } }),
      sk('b2ds_mizrak', 'Gök Mızrakları', 'Çatlak halesinden arenaya ışık mızrakları indirir.', 12, 'storm', 3.4, 'cast', 'light', '#ffd87a', 'thunder',
        { radius: 10, strikes: 10, interval: 0.2 }, tele('circle', 10, 1.3, 'self'), 2, { element: 'light' }),
      sk('b2ds_kalkan', 'Yasak Kalkan', 'Kanatlarıyla kendini sarar; saldırıların bir kısmını geri yansıtır.', 18, 'reflect', 0, 'roar', 'light', '#fff4d0', 'shield',
        { duration: 2.5, frac: 0.6 }, null, 2),
      sk('b2ds_ucus', 'Son Uçuş', 'Kırık kanadıyla son kez göğe yükselir ve hedefe dalar.', 15, 'fly_dive', 4.4, 'leap', 'light', '#ffffff', 'explosion',
        { height: 12, radius: 7 }, tele('circle', 7, 1.4, 'target'), 3),
      sk('b2ds_gunes', 'Karartılmış Güneş', 'Halesinin son ışığını kararmış bir güneş ışınına çevirir.', 18, 'beam', 5.4, 'beam', 'light', '#b07bff', 'laser',
        { length: 20, width: 2.8, duration: 2, ticks: 8 }, tele('line', 20, 1.5, 'self', 2.8), 3, { element: 'shadow', status: { id: 'armorbreak', chance: 0.6, time: 5 } }),
    ],
    phaseInfo: [
      { speed: 1.15, cdMul: 0.85, summon: { id: 'm_zaman', count: 3 }, text: 'Kırık kanat yeniden açılıyor!' },
      { speed: 1.3, cdMul: 0.7, summon: { id: 'm_golge', count: 3 }, text: 'Hale tamamen karardı!' },
    ],
  }),

  // ------------------------------------------------------------ 10. final overlord of the Karanlık Konsey
  b2_kadim_hukumdar: boss({
    id: 'b2_kadim_hukumdar', name: 'Kadim Hükümdar', bossTitle: 'Karanlık Konsey\'in Efendisi', faction: 'karanlik_konsey', element: 'cosmic',
    desc: 'Çoklu evreni kıran Karanlık Konsey\'in perdenin ardındaki gerçek efendisi. Yedi mührü, sayısız evrenin çöküşünü taşır.',
    intro: 'Bütün evrenleri ben kırdım. Sizin küçük takımınız mı beni durduracak? Gelin, sonun nasıl göründüğünü görün.',
    lines: { phase2: 'Mühürler açılıyor. Konsey\'in gerçek gücünü görün!', phase3: 'Yeter! Bu evren de diğerleri gibi sönecek!', death: 'Olamaz... bir... evren... bana direndi...' },
    voice: { pitch: 0.3, rate: 0.75 },
    base: { hp: 16800, atk: 180, def: 100, spd: 3.8 }, anim: 'mage', color: '#ff2a4a', radius: 2.6,
    model: { body: 'cosmic', custom: 'b2_overlord', height: 12, colors: { primary: '#120c1c', secondary: '#2c1f3d', accent: '#d4a73a', skin: '#3a2f44', glow: '#ff2a4a' } },
    attack: { dmg: 1.4, range: 12, arc: 0, anim: 'cast', proj: { speed: 16, color: '#ff2a4a', size: 0.6, kind: 'orb' }, knock: 2, fx: 'cosmic', sfx: 'void' },
    skills: [
      sk('b2kh_muhur', 'Konsey Mührü', 'Asasını yere vurur; önüne doğru mühür çizgisi boyunca kara dikenler yükselir.', 8, 'ground_spike', 3.2, 'slam', 'void', '#ff2a4a', 'crystal',
        { count: 10, length: 18 }, tele('line', 18, 1.1, 'self', 3)),
      sk('b2kh_yildiz', 'Yıldız Düşüşü', 'Gökyüzünden hedef alanına sönmüş yıldız parçaları yağdırır.', 10, 'barrage', 3.4, 'cast', 'cosmic', '#ff7a5a', 'explosion',
        { count: 14, radius: 9, interval: 0.1 }, tele('circle', 9, 1.3, 'target'), 1, { element: 'cosmic' }),
      sk('b2kh_zincir', 'Kozmik Zincir', 'Hedeften hedefe atlayan kızıl bir kozmik zincir fırlatır.', 9, 'chain', 3.0, 'cast', 'cosmic', '#ff2a4a', 'energy',
        { jumps: 6, range: 9, decay: 0.85 }, tele('circle', 3, 0.9, 'target'), 1, { element: 'cosmic', status: { id: 'weaken', chance: 0.5, time: 4 } }),
      sk('b2kh_hasat', 'Ruh Hasadı', 'Çevresindeki herkesin yaşam gücünü yedi mühre doğru emer.', 15, 'drain', 3.6, 'cast', 'shadow', '#a02cff', 'void',
        { radius: 9, duration: 3.5, lifesteal: 0.4 }, tele('circle', 9, 1.3, 'self'), 2),
      sk('b2kh_taht', 'Taht Kalkanı', 'Yedi mühür önünde birleşip kırılmaz bir kalkan oluşturur.', 22, 'shield', 0, 'roar', 'cosmic', '#d4a73a', 'shield',
        { amount: 0.12, duration: 8 }, null, 2),
      sk('b2kh_kirilis', 'Evrenin Kırılışı', 'Elini savurup önündeki dev yayı gerçekliği yaran bir ışınla tarar.', 18, 'beam_sweep', 5.6, 'beam', 'cosmic', '#ff2a4a', 'laser',
        { length: 24, width: 3, arc: 200, duration: 3 }, tele('cone', 24, 1.6, 'self', 200), 3, { element: 'cosmic' }),
      sk('b2kh_delik', 'Kadim Kara Delik', 'Asasındaki sönmüş yıldızı hedefin üzerine bırakıp kara deliğe çevirir.', 16, 'vortex', 4.4, 'cast', 'void', '#7a5cff', 'void',
        { radius: 10, duration: 4.5, pull: 7 }, tele('circle', 10, 1.4, 'target'), 3, { element: 'void' }),
      sk('b2kh_son', 'Sonsuzluğun Sonu', 'Bütün mühürleri aynı anda patlatır; arena kızıl bir ışıkla yıkanır.', 26, 'aoe', 7.0, 'roar', 'cosmic', '#ffffff', 'ult',
        { radius: 14, hits: 1 }, tele('circle', 14, 1.6, 'self'), 3, { element: 'cosmic' }),
    ],
    phaseInfo: [
      { speed: 1.1, cdMul: 0.85, summon: { id: 'm_robot', count: 3 }, text: 'Mühürler açılıyor!' },
      { speed: 1.25, cdMul: 0.7, summon: { id: 'm_golge', count: 4 }, text: 'Kadim Hükümdar gerçek yüzünü gösteriyor!' },
    ],
  }),
};

export const BOSS2_IDS = Object.keys(ENEMIES2);

/* ================================================================== quality (set for the duration of one buildEnemy2 call) */
// 'low' | 'medium' | 'high' ('ultra' → 'high'); default globalThis.__NL_QUALITY. medium keeps the v2 geometry density,
// low trims segment counts (phones), high smooths every curved surface and adds the extra cinematic detail layers.
const resolveQ = (q) => { const v = q ?? globalThis.__NL_QUALITY ?? 'high'; return v === 'low' || v === 'medium' ? v : 'high'; };
let Q = 'high';
const isHi = () => Q === 'high', isLo = () => Q === 'low';
// segment count for round cross sections (≥ 7 sides = meant to look round; fewer = deliberate facets, kept as is)
const sq = (n) => (n < 7 ? n : Q === 'low' ? Math.max(6, Math.round(n * 0.7)) : Q === 'high' ? Math.round(n * 1.5) : n);

/* ================================================================== geometry library (shared, cached per quality) */
const GC = new Map();
const gc = (key, make) => { let g = GC.get(key); if (!g) { g = make(); g.userData.shared = true; GC.set(key, g); } return g; };
const SPHQ = { low: [[6, 4], [8, 6], [12, 8]], medium: [[8, 6], [12, 9], [18, 12]], high: [[10, 8], [18, 13], [28, 18]] };
const G = {
  box: () => gc('box', () => new THREE.BoxGeometry(1, 1, 1)),
  // bevelled box (soft armour plates, high only; elsewhere a plain box)
  rbox: () => (isHi() ? gc('rbox', () => roundBox(0.12)) : G.box()),
  sph: (d = 1) => gc('sph' + d + Q, () => new THREE.SphereGeometry(1, SPHQ[Q][d][0], SPHQ[Q][d][1])),
  hemi: (d = 1) => gc('hemi' + d + Q, () => new THREE.SphereGeometry(1, SPHQ[Q][d][0], Math.ceil(SPHQ[Q][d][1] / 2), 0, TAU, 0, HALF)),
  halfSph: () => gc('halfSph' + Q, () => new THREE.SphereGeometry(1, sq(10), sq(9), 0, PI)), // +X..-X half facing +Z
  cyl: (taper = 1, sides = 8) => gc(`cyl${taper},${sides}${Q}`, () => new THREE.CylinderGeometry(taper, 1, 1, sq(sides))),
  tube: (taper = 1, sides = 12) => gc(`tube${taper},${sides}${Q}`, () => new THREE.CylinderGeometry(taper, 1, 1, sq(sides), 1, true)),
  cone: (sides = 6) => gc('cone' + sides + Q, () => new THREE.ConeGeometry(1, 1, sq(sides))),
  tor: (tube = 0.08, ts = 24, rs = 6) => gc(`tor${tube},${ts},${rs}${Q}`, () => new THREE.TorusGeometry(1, tube, isHi() ? rs + 2 : isLo() ? Math.max(4, rs - 2) : rs, sq(ts))),
  arc: (tube, arc, ts = 12) => gc(`arc${tube},${arc},${ts}${Q}`, () => new THREE.TorusGeometry(1, tube, isHi() ? 7 : 5, sq(ts), arc)),
  ico: (d = 0) => gc('ico' + d, () => new THREE.IcosahedronGeometry(1, d)),
  oct: () => gc('oct', () => new THREE.OctahedronGeometry(1, 0)),
  dod: () => gc('dod', () => new THREE.DodecahedronGeometry(1, 0)),
  disc: (n = 20) => gc('disc' + n + Q, () => new THREE.CircleGeometry(1, sq(n))),
  // smooth anatomical limb along +Y (-0.5..0.5), radius 1 at the base → taper at the top, soft muscle bulge, closed caps
  limb: (taper = 0.8, bulge = 0.12) => gc(`limb${taper},${bulge}${Q}`, () => {
    const t = taper, pts = [];
    const prof = [[0, -0.5], [0.55, -0.49], [0.9, -0.44], [1 + bulge * 0.6, -0.3], [1 + bulge, -0.12], [(1 + t) / 2 + bulge * 0.7, 0.08], [t * (1 + bulge * 0.3), 0.3], [t * 0.95, 0.44], [t * 0.6, 0.495], [0, 0.5]];
    for (const p of prof) pts.push(new THREE.Vector2(p[0], p[1]));
    return new THREE.LatheGeometry(pts, sq(10));
  }),
};
// Box with bevelled edges (unit size), used for armour plates on high.
function roundBox(r) {
  const g = new THREE.BoxGeometry(1, 1, 1, 2, 2, 2), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const ax = Math.abs(v.x), ay = Math.abs(v.y), az = Math.abs(v.z);
    // pull the edge/corner vertices inward so every edge reads as a chamfer
    const e = (ax > 0.49 ? 1 : 0) + (ay > 0.49 ? 1 : 0) + (az > 0.49 ? 1 : 0);
    if (e >= 2) { const k = 1 - r * (e - 1) * 0.5; if (ax > 0.49) v.x *= k; if (ay > 0.49) v.y *= k; if (az > 0.49) v.z *= k; }
    p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
}
// Extruded 2D outline (x,y) → depth along Z, centered on z=0.
function shapeGeo(key, pts, depth = 0.1, bevel = 0) {
  const bv = isLo() ? 0 : bevel;
  return gc('shape:' + key + (bv ? Q : 'f'), () => {
    const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: bv > 0, bevelThickness: bv, bevelSize: bv, bevelSegments: isHi() ? 2 : 1, steps: 1, curveSegments: 4 });
    g.translate(0, 0, -depth / 2); g.computeVertexNormals();
    return g;
  });
}
// Triangle-fan membrane from points (x,y,z); tris = index triples. Double-sided material expected.
// uv.x runs 0 at the first point → 1 at the farthest (lets a vein/gradient map read along the membrane).
function membraneGeo(key, P, tris) {
  return gc('mem:' + key, () => {
    const pos = [], uv = [];
    let far = 1e-6; for (const q of P) far = Math.max(far, Math.hypot(q[0] - P[0][0], q[1] - P[0][1], q[2] - P[0][2]));
    for (const t of tris) for (const i of t) { const q = P[i]; pos.push(q[0], q[1], q[2]); uv.push(Math.hypot(q[0] - P[0][0], q[1] - P[0][1], q[2] - P[0][2]) / far, i / P.length); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  });
}
const fan = (n) => { const t = []; for (let i = 1; i < n - 1; i++) t.push([0, i, i + 1]); return t; };
function latheGeo(key, pts, seg = 18) { return gc('lathe:' + key + Q, () => new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), sq(seg))); }
// Lathe with radial fold ridges (robes, skirts): n folds whose depth grows toward the hem (y = pts[last]).
function foldLathe(key, pts, seg = 24, folds = 10, amp = 0.06) {
  return gc('flathe:' + key + Q, () => {
    const g = new THREE.LatheGeometry(pts.map((p) => new THREE.Vector2(p[0], p[1])), sq(seg)), P = g.attributes.position;
    const y0 = pts[0][1], y1 = pts[pts.length - 1][1];
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i), a = Math.atan2(z, x), t = Math.max(0, Math.min(1, (y - y0) / (y1 - y0 || 1)));
      const k = 1 + amp * Math.pow(t, 1.2) * (Math.sin(a * folds) * 0.75 + Math.sin(a * folds * 3 + 1.1) * 0.25);
      P.setX(i, x * k); P.setZ(i, z * k);
    }
    g.computeVertexNormals();
    return g;
  });
}
// lighten (k > 0) / darken (k < 0) a hex colour toward white / black
const shade = (hex, k) => { const c = new THREE.Color(hex); return '#' + (k >= 0 ? c.lerp(new THREE.Color('#ffffff'), k) : c.multiplyScalar(1 + k)).getHexString(); };
function helixGeo(key, turns, r, h, tubeR, n = 48) {
  return gc('helix:' + key + Q, () => {
    const p = [], N = isLo() ? Math.round(n * 0.6) : isHi() ? n * 2 : n;
    for (let i = 0; i <= N; i++) { const t = i / N, a = t * turns * TAU; p.push(new THREE.Vector3(Math.cos(a) * r, -t * h, Math.sin(a) * r)); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p), N, tubeR, isHi() ? 6 : 4, false);
  });
}
// Smooth tapered tube through points [x,y,z,r] (Catmull-Rom spine, per-ring radius, closed rounded ends).
// Used for serpent coils / tails / necks: one seamless surface instead of a stack of cylinders + ball joints.
function taperTube(key, pts, radial = 14, perSeg = 3, flatten = 1) {
  return gc('ttube:' + key + Q, () => {
    const R = sq(radial), per = isLo() ? Math.max(1, perSeg - 1) : isHi() ? perSeg * 2 : perSeg;
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
    const N = (pts.length - 1) * per, frames = curve.computeFrenetFrames(N, false);
    const rad = (t) => { const f = t * (pts.length - 1), i = Math.min(pts.length - 2, Math.floor(f)), k = f - i; return pts[i][3] * (1 - k) + pts[i + 1][3] * k; };
    const pos = [], nor = [], uv = [], idx = [], P = new THREE.Vector3(), Nn = new THREE.Vector3();
    const ringAt = (i, t, rr) => {
      curve.getPointAt(t, P); const n = frames.normals[i], bn = frames.binormals[i];
      for (let j = 0; j <= R; j++) {
        const a = j / R * TAU, c = Math.cos(a), s = Math.sin(a);
        Nn.set(c * n.x + s * bn.x * flatten, c * n.y + s * bn.y * flatten, c * n.z + s * bn.z * flatten);
        pos.push(P.x + (c * n.x + s * bn.x * flatten) * rr, P.y + (c * n.y + s * bn.y * flatten) * rr, P.z + (c * n.z + s * bn.z * flatten) * rr);
        Nn.normalize(); nor.push(Nn.x, Nn.y, Nn.z); uv.push(j / R, t * pts.length);
      }
    };
    for (let i = 0; i <= N; i++) { const t = i / N; ringAt(i, t, rad(t)); }
    for (let i = 0; i < N; i++) for (let j = 0; j < R; j++) { const a = i * (R + 1) + j, b = a + R + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } // outward-facing winding
    // end caps (fans)
    for (const [ri, t, dir] of [[0, 0, -1], [N, 1, 1]]) {
      curve.getPointAt(t, P); const c0 = pos.length / 3, tg = frames.tangents[ri];
      pos.push(P.x + tg.x * dir * rad(t) * 0.6, P.y + tg.y * dir * rad(t) * 0.6, P.z + tg.z * dir * rad(t) * 0.6); nor.push(tg.x * dir, tg.y * dir, tg.z * dir); uv.push(0.5, t);
      for (let j = 0; j < R; j++) { const a = ri * (R + 1) + j; if (dir < 0) idx.push(c0, a + 1, a); else idx.push(c0, a, a + 1); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    return g;
  });
}
// Blade outline along +X (grip at 0): length L, base half width w, tip.
const bladePts = (L, w, tipW = 0) => [[0, -w], [L * 0.85, -w * 0.8], [L, tipW], [L * 0.85, w * 0.8], [0, w]];

/* ------------------------------------------------------------------ soft glow halo texture (pure data, works in Node) */
let HALO_TEX = null;
function haloTex() {
  if (HALO_TEX) return HALO_TEX;
  const N = 64, d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const r = Math.hypot(x - N / 2 + 0.5, y - N / 2 + 0.5) / (N / 2), a = Math.max(0, 1 - r);
    const v = Math.round(255 * Math.pow(a, 2.2)), i = (y * N + x) * 4;
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = v;
  }
  HALO_TEX = new THREE.DataTexture(d, N, N, THREE.RGBAFormat); HALO_TEX.needsUpdate = true; HALO_TEX.userData.shared = true;
  return HALO_TEX;
}

/* ================================================================== per-rig material kit */
// Material look v3: per-kind generated detail maps (textures.js: normal + colour grain, + roughness on high; browser only,
// medium/high), env reflections, a view-dependent rim light in the boss's element colour (medium/high) and CONTROLLED glow:
// emissive parts are not tone mapped, sit on a dark albedo and use moderate intensities, so eyes/cores/seams keep their hue
// instead of blooming into white blobs. Glow tiers via o.ei: seams ≈ 1.1, eyes/cores ≈ 1.8–2.4 (small surfaces only).
const GLOW_K = 0.72;               // global emissive scale for b2 glow parts (keeps saturated hues under AgX + HDR bloom)
const KIND_TEX = { metal: 'metal', armor: 'hex', hex: 'hex', scales: 'scales', fabric: 'fabric', leather: 'leather', skin: 'skin', carbon: 'carbon', rock: 'leather', chitin: 'carbon' };
const KIND_ENV = { metal: 1.0, armor: 0.9, hex: 0.9, scales: 0.75, fabric: 0.35, leather: 0.5, skin: 0.35, carbon: 0.9, rock: 0.35, chitin: 0.95 };
// rim light injection (one shared program variant)
function addRim(m, color, k) {
  const u = { value: new THREE.Color(color).multiplyScalar(k) };
  m.userData.rimU = u; m.userData.rimBase = u.value.clone();
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uB2Rim = u;
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uB2Rim;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\t{ float b2nv = 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ); totalEmissiveRadiance += uB2Rim * ( b2nv * b2nv * b2nv ); }');
  };
  m.customProgramCacheKey = () => 'b2rim';
}
function makeKit(st, opts = {}) {
  const materials = [], glowMats = [], extras = [], cache = new Map(), texCache = new Map();
  const rimColor = opts.rim || '#8090ff';
  let TX = null; try { TX = opts.TX || null; } catch (e) { TX = null; }
  const detail = (kind, rep) => {
    if (!TX || isLo() || !KIND_TEX[kind]) return null;
    const key = kind + '|' + rep;
    if (texCache.has(key)) return texCache.get(key);
    let maps = null; try { maps = TX.getMaps?.(KIND_TEX[kind], { size: isHi() ? 256 : 128 }) ?? null; } catch (e) { maps = null; }
    let out = null;
    if (maps) {
      const cl = (t) => { if (!t) return null; const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(rep, rep); c.needsUpdate = true; extras.push(c); return c; };
      out = { map: cl(maps.map), normalMap: cl(maps.normalMap), roughnessMap: isHi() ? cl(maps.roughnessMap) : null, ns: maps.normalScale ?? 0.5 };
    }
    texCache.set(key, out);
    return out;
  };
  function mat(color, o = {}) {
    const key = color + '|' + (o.metal ?? '') + '|' + (o.rough ?? '') + '|' + (o.glow ? 1 : 0) + '|' + (o.ei ?? '') + '|' + (o.opacity ?? '') + '|' + (o.double ? 1 : 0) + '|' + (o.flat ? 1 : 0) + '|' + (o.emissive || '') + '|' + (o.key || '') + '|' + (o.kind || '') + '|' + (o.rep || '') + '|' + (o.rim ?? '') + '|' + (o.vc ? 1 : 0);
    let m = cache.get(key);
    if (m) return m;
    const opacity = o.opacity ?? 1;
    const glow = !!o.glow;
    const base = new THREE.Color(color);
    m = new THREE.MeshStandardMaterial({
      color: glow ? base.clone().multiplyScalar(0.3) : base, metalness: o.metal ?? 0.3, roughness: o.rough ?? 0.6, flatShading: !!o.flat,
      transparent: opacity < 1, opacity, depthWrite: opacity >= 1,
      side: o.double ? THREE.DoubleSide : THREE.FrontSide, vertexColors: !!o.vc,
      emissive: glow ? base : (o.emissive || '#000000'), emissiveIntensity: glow ? (o.ei ?? 1.6) * GLOW_K : (o.ei ?? 1),
    });
    if (glow) { m.toneMapped = false; m.roughness = Math.min(m.roughness, 0.4); }
    m.envMapIntensity = o.env ?? (KIND_ENV[o.kind] ?? (m.metalness >= 0.5 ? 0.9 : 0.5));
    if (!glow && opacity >= 1 && o.kind) {
      const d = detail(o.kind, o.rep || 4);
      if (d) {
        if (d.map) m.map = d.map;
        if (d.normalMap) { m.normalMap = d.normalMap; const ns = d.ns * (o.ns ?? 1); m.normalScale.set(ns, ns); }
        if (d.roughnessMap) m.roughnessMap = d.roughnessMap;
      }
    }
    if (!glow && !isLo() && o.rim !== 0 && opacity >= 0.6) addRim(m, rimColor, (o.rim ?? 1) * (isHi() ? 0.32 : 0.26));
    m.userData.baseEm = m.emissive.clone(); m.userData.baseEI = m.emissiveIntensity; m.userData.origEI = m.emissiveIntensity; m.userData.glow = glow;
    cache.set(key, m); materials.push(m); if (glow) glowMats.push(m);
    return m;
  }
  function tint(hex) {
    st.tinted = hex != null;
    for (const m of materials) {
      if (hex == null) { m.emissive.copy(m.userData.baseEm); m.emissiveIntensity = m.userData.baseEI; }
      else { m.emissive.set(hex); m.emissiveIntensity = Math.max(0.9, m.userData.glow ? m.userData.baseEI : 0.9); }
    }
  }
  function setPhase(n) {
    const k = 1 + 0.3 * (n - 1);
    for (const m of glowMats) { m.userData.baseEI = m.userData.origEI * k; if (!st.tinted) m.emissiveIntensity = m.userData.baseEI; }
    for (const m of materials) if (m.userData.rimU) m.userData.rimU.value.copy(m.userData.rimBase).multiplyScalar(1 + 0.35 * (n - 1));
    for (const h of halos) h.userData.phaseK = 1 + 0.25 * (n - 1);
  }
  // soft additive halo billboards around cores/eyes (a controlled bloom stand-in; not in rig.materials, never tinted)
  const halos = [];
  function halo(parent, p, size, color, o = {}) {
    if (isLo() && !o.always) return null;
    const hm = new THREE.SpriteMaterial({ map: haloTex(), color, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: o.opacity ?? 0.55, toneMapped: false });
    extras.push(hm);
    const sp = new THREE.Sprite(hm); sp.name = 'halo'; sp.position.set(p[0], p[1], p[2]); sp.scale.setScalar(size);
    sp.raycast = () => {}; sp.userData.live = true; sp.userData.size = size; sp.userData.op = hm.opacity; sp.userData.phaseK = 1; sp.userData.pulse = o.pulse ?? 0.15; sp.userData.ph = o.ph ?? 0;
    parent.add(sp); halos.push(sp);
    return sp;
  }
  const updateHalos = (t) => {
    for (const h of halos) {
      const k = h.userData.phaseK * (1 + Math.sin(t * 2.6 + h.userData.ph) * h.userData.pulse);
      h.scale.setScalar(h.userData.size * k); h.material.opacity = Math.min(1, h.userData.op * (0.8 + 0.2 * k)) * (st.tinted ? 0.4 : 1);
    }
  };
  const dispose = () => { for (const m of materials) m.dispose(); for (const x of extras) x.dispose(); };
  return { materials, glowMats, mat, tint, setPhase, dispose, halo, halos, updateHalos };
}

/* ================================================================== mesh helpers */
const _up = new THREE.Vector3(0, 1, 0), _va = new THREE.Vector3(), _vb = new THREE.Vector3();
function M(parent, geo, mat, p = [0, 0, 0], s = [1, 1, 1], r = null, order = null) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(p[0], p[1], p[2]);
  if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(s[0], s[1], s[2]);
  if (r) { if (order) m.rotation.order = order; m.rotation.set(r[0], r[1], r[2]); }
  parent.add(m);
  return m;
}
const live = (o) => { o.userData.live = true; return o; };
// cylinder segment a→b (parent-local), radius r at a, r*taper at b
function seg(parent, a, b, r, mat, taper = 1, sides = 8) {
  _va.set(a[0], a[1], a[2]); _vb.set(b[0], b[1], b[2]);
  const d = _vb.clone().sub(_va); const len = d.length() || 0.001;
  const m = new THREE.Mesh(G.cyl(taper, sides), mat);
  m.scale.set(r, len, r);
  m.position.copy(_va).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(_up, d.normalize());
  parent.add(m);
  return m;
}
// mesh aligned so its local +Y points from a toward b (for cones/spikes): tip at b
function spike(parent, a, b, r, mat, sides = 5) {
  _va.set(a[0], a[1], a[2]); _vb.set(b[0], b[1], b[2]);
  const d = _vb.clone().sub(_va); const len = d.length() || 0.001;
  const m = new THREE.Mesh(G.cone(sides), mat);
  m.scale.set(r, len, r);
  m.position.copy(_va).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(_up, d.normalize());
  parent.add(m);
  return m;
}
function piv(parent, name, p = [0, 0, 0]) { const o = new THREE.Object3D(); o.name = name; o.position.set(p[0], p[1], p[2]); parent.add(o); return o; }
// ring lying in the parent's XZ plane
const ringXZ = (parent, r, tube, mat, p = [0, 0, 0], ts = 24, sy = 1) => M(parent, G.tor(tube, ts), mat, p, [r, r * sy, r], [HALF, 0, 0]);

const BONE_NAMES = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'shR', 'armL', 'armR', 'elL', 'elR', 'handL', 'handR', 'legL', 'legR', 'knL', 'knR', 'footL', 'footR'];
// Standard skeleton (same convention as humanoid.js/enemies.js): arm/leg pivots under mirror nodes (scale.z=-1) so a positive
// X rotation swings a limb FORWARD; v.armX / v.legX and el/kn/hand/foot children are in the normal frame. Left side = +X.
function skeleton(root, pos) {
  const b = {}, v = {};
  const P = (n, flip) => { const p = pos[n] || [0, 0, 0]; return flip ? [p[0], p[1], -p[2]] : p; };
  b.hips = piv(root, 'hips', P('hips'));
  b.spine = piv(b.hips, 'spine', P('spine')); b.chest = piv(b.spine, 'chest', P('chest'));
  b.neck = piv(b.chest, 'neck', P('neck')); b.head = piv(b.neck, 'head', P('head'));
  const legMirror = piv(b.hips, 'legMirror'); legMirror.scale.z = -1;
  for (const s of ['L', 'R']) {
    b['sh' + s] = piv(b.chest, 'sh' + s, P('sh' + s));
    const am = piv(b['sh' + s], 'armMirror' + s); am.scale.z = -1;
    b['arm' + s] = piv(am, 'arm' + s, P('arm' + s, true));
    v['arm' + s] = piv(b['arm' + s], 'armVis' + s); v['arm' + s].scale.z = -1;
    b['el' + s] = piv(b['arm' + s], 'el' + s, P('el' + s, true)); b['el' + s].scale.z = -1;
    b['hand' + s] = piv(b['el' + s], 'hand' + s, P('hand' + s));
    b['leg' + s] = piv(legMirror, 'leg' + s, P('leg' + s, true));
    v['leg' + s] = piv(b['leg' + s], 'legVis' + s); v['leg' + s].scale.z = -1;
    b['kn' + s] = piv(b['leg' + s], 'kn' + s, P('kn' + s, true)); b['kn' + s].scale.z = -1;
    b['foot' + s] = piv(b['kn' + s], 'foot' + s, P('foot' + s));
  }
  b.weaponR = piv(b.handR, 'weaponR', P('weaponR')); b.weaponL = piv(b.handL, 'weaponL', P('weaponL'));
  return { b, v };
}
const SIDES = [['L', 1], ['R', -1]];

/* ------------------------------------------------------------------ shared rig features */
// Root motion tracker: st.speed (m/s, smoothed). Must be the first updater.
function motionTracker(B) {
  const { root, st } = B; let lx = NaN, lz = NaN;
  B.up.push((dt) => {
    const x = root.position.x, z = root.position.z;
    if (dt > 0 && Number.isFinite(lx)) { const v = Math.hypot(x - lx, z - lz) / dt; st.speed += (Math.min(v, 20) - st.speed) * Math.min(1, dt * 6); }
    lx = x; lz = z;
  });
}
// Hanging cloth (cape/banner/tatters): strips of chained pivots. Plane = XY (hangs along -Y), thickness on Z.
function cloth(B, parent, o) {
  const strips = o.strips || 3, segs = o.segs || 4, W = o.w, L = o.len, segL = L / segs, sw = W / strips;
  const chains = [];
  for (let i = 0; i < strips; i++) {
    const x = (i - (strips - 1) / 2) * sw;
    let p = piv(parent, 'cloth' + i, [o.pos[0] + x, o.pos[1], o.pos[2]]);
    const ch = [];
    const tear = o.tatter ? 0.55 + 0.45 * hash(i * 7.3 + (o.seed || 0)) : 1;
    for (let j = 0; j < segs; j++) {
      const last = j === segs - 1, len = last ? segL * tear : segL;
      M(p, G.box(), o.mat, [0, -len / 2, 0], [sw * (o.gap ?? 0.96), len * 1.04, o.thick || 0.03]);
      if (o.trim && last) M(p, G.box(), o.trim, [0, -len + 0.02, 0.005], [sw * 0.96, Math.max(0.04, segL * 0.08), (o.thick || 0.03) * 1.4]);
      if (o.dots && j > 0) for (let k = 0; k < 2; k++) M(p, G.ico(0), o.dots, [(hash(i * 13 + j * 5 + k) - 0.5) * sw * 0.8, -len * hash(i + j * 3 + k * 11), -(o.thick || 0.03)], segL * 0.035);
      ch.push(p);
      if (!last) p = piv(p, 'cloth' + i + '_' + j, [0, -len, 0]);
    }
    chains.push(ch);
  }
  const base = o.base ?? -0.12, amp = o.amp ?? 0.09, side = o.side ?? 1;
  B.up.push((dt, t) => {
    const flare = Math.min(1, B.st.speed / 6) * (o.flare ?? 0.5);
    for (let i = 0; i < chains.length; i++) {
      const ch = chains[i];
      for (let j = 0; j < ch.length; j++) {
        const w = Math.sin(t * (o.freq || 1.6) + j * 0.7 + i * 1.3);
        ch[j].rotation.x = side * ((j === 0 ? base - flare : -flare * 0.3) + w * amp * (j + 1) / ch.length);
        ch[j].rotation.z = Math.sin(t * 1.1 + i * 2 + j) * amp * 0.35;
      }
    }
  });
  return chains;
}
// Smooth limb a→b (anatomical lathe profile on medium/high, plain cylinder on low). Same frame rules as seg().
function limbSeg(parent, a, b, r, mat, taper = 1, bulge = 0.1, sides = 8) {
  if (isLo()) return seg(parent, a, b, r, mat, taper, sides);
  _va.set(a[0], a[1], a[2]); _vb.set(b[0], b[1], b[2]);
  const d = _vb.clone().sub(_va); const len = d.length() || 0.001;
  const m = new THREE.Mesh(G.limb(Math.round(taper * 20) / 20, bulge), mat);
  m.scale.set(r, len * 1.06, r);
  m.position.copy(_va).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(_up, d.normalize());
  parent.add(m);
  return m;
}
// Controlled glowing eye: dark socket, saturated iris, dark slit pupil (high), small soft halo (medium/high).
function glowEye(B, parent, p, r, glowMat, o = {}) {
  const { kit } = B, dark = B.lo ? null : o.dark || kit.mat('#07060a', { metal: 0.4, rough: 0.25, rim: 0 });
  const sx = o.sx ?? 1.3, sy = o.sy ?? 0.75;
  if (!B.lo) M(parent, G.sph(1), dark, [p[0], p[1], p[2] - r * 0.25], [r * sx * 1.25, r * sy * 1.35, r * 0.6], o.rot || null);
  M(parent, G.sph(1), glowMat, p, [r * sx, r * sy, r * 0.55], o.rot || null);
  if (B.hi && o.slit !== false) M(parent, G.box(), dark, [p[0], p[1], p[2] + r * 0.5], [r * 0.18, r * sy * 1.6, r * 0.08], o.rot || null);
  kit.halo(parent, [p[0], p[1], p[2] + r * 0.6], r * (o.halo ?? 5), o.color || glowMat.emissive.getStyle(), { opacity: o.op ?? 0.4, ph: p[0] * 3 });
}
// Flickering flame tongues (animated, live): n glowing cones around p, licking upward along +Y of the parent.
function flames(B, parent, p, o = {}) {
  const { kit, up } = B, n = B.lo ? Math.min(2, o.n || 4) : o.n || 4, H = o.h || 0.5, R = o.r || 0.12;
  const outer = kit.mat(o.color || '#ff6a1a', { glow: true, ei: o.ei ?? 1.5, opacity: 0.7, key: 'flame' });
  const inner = kit.mat(o.core || '#ffd27a', { glow: true, ei: (o.ei ?? 1.5) * 1.15, opacity: 0.85, key: 'flameCore' });
  const list = [], base = piv(parent, 'flames', p);
  for (let i = 0; i < n; i++) {
    const a = i / n * TAU + (o.seed || 0), off = i ? R * 0.9 : 0;
    const f = piv(base, 'flame' + i, [Math.cos(a) * off, 0, Math.sin(a) * off]);
    live(M(f, G.cone(7), outer, [0, H * 0.5, 0], [R, H, R]));
    if (i === 0 && !B.lo) live(M(f, G.cone(6), inner, [0, H * 0.32, 0], [R * 0.55, H * 0.6, R * 0.55]));
    list.push([f, i * 1.7 + (o.seed || 0), i ? 0.75 : 1]);
  }
  up.push((dt, t) => {
    const k = 1 + 0.2 * (B.st.phase - 1);
    for (const [f, ph, s] of list) {
      const fl = 0.75 + 0.25 * Math.sin(t * 11 + ph) + 0.15 * Math.sin(t * 23 + ph * 3);
      f.scale.set(s * (1.1 - fl * 0.2), s * fl * k, s * (1.1 - fl * 0.2));
      f.rotation.z = Math.sin(t * 5 + ph) * 0.18; f.rotation.x = Math.cos(t * 4.3 + ph) * 0.12;
    }
  });
  return base;
}
// Waving tendrils / tentacles: chained pivots of tapered segments, curling with a travelling wave.
function tendrils(B, parent, roots, o = {}) {
  const { up } = B, segs = B.lo ? Math.max(3, (o.segs || 6) - 2) : o.segs || 6, L = o.len || 1, R = o.r || 0.08;
  const chains = [];
  roots.forEach((rp, ti) => {
    let p = piv(parent, 'tendril' + ti, rp.p); p.rotation.set(rp.rx || 0, rp.ry || 0, rp.rz || 0);
    const ch = [];
    for (let j = 0; j < segs; j++) {
      const k0 = 1 - j / segs, k1 = 1 - (j + 1) / segs, l = L / segs;
      limbSeg(p, [0, 0, 0], [0, -l, 0], R * (0.25 + 0.75 * k0), o.mat, (0.25 + 0.75 * k1) / (0.25 + 0.75 * k0), 0.05, 7);
      if (o.glow && j % 2 === 1) M(p, G.tor(0.25, 10), o.glow, [0, -l * 0.5, 0], [R * (0.3 + 0.75 * k0), R * (0.3 + 0.75 * k0), R * 0.35], [HALF, 0, 0]);
      ch.push(p);
      if (j < segs - 1) p = piv(p, 'td' + ti + '_' + j, [0, -l, 0]);
    }
    if (o.tip) M(p, G.sph(0), o.tip, [0, -L / segs, 0], R * 0.35);
    chains.push([ch, ti * 1.9 + (o.seed || 0)]);
  });
  up.push((dt, t) => {
    const sp = (o.speed || 1.3) * (1 + 0.25 * (B.st.phase - 1)), a = o.amp || 0.22;
    for (const [ch, ph] of chains) for (let j = 0; j < ch.length; j++) {
      ch[j].rotation.x = (j ? 0 : ch[j].userData.rx0 ?? 0) + Math.sin(t * sp + ph - j * 0.7) * a * (0.4 + j / ch.length) + (o.curl || 0) * (j ? 1 : 0);
      ch[j].rotation.z = (j ? 0 : ch[j].userData.rz0 ?? 0) + Math.cos(t * sp * 0.8 + ph * 1.3 - j * 0.6) * a * 0.6 * (j / ch.length);
    }
  });
  for (const [ch] of chains) { ch[0].userData.rx0 = ch[0].rotation.x; ch[0].userData.rz0 = ch[0].rotation.z; }
  return chains;
}
// Ring of small rune ticks on the parent's XY plane (static detail, high/medium).
function runeRing(parent, r, n, mat, p = [0, 0, 0], sz = 0.06, rot = null) {
  const g = piv(parent, 'runes', p); if (rot) g.rotation.set(rot[0], rot[1], rot[2]);
  for (let i = 0; i < n; i++) { const a = i / n * TAU; M(g, i % 3 ? G.box() : G.oct(), mat, [Math.cos(a) * r, Math.sin(a) * r, 0], i % 3 ? [sz * 0.35, sz, sz * 0.3] : [sz * 0.6, sz * 0.6, sz * 0.3], [0, 0, a]); }
  return g;
}
// Smooth flowing cape: ONE deforming grid mesh (replaces stacks of box strips that read as flat boards).
// Hangs from o.pos in the parent's XY plane along -Y, wraps around the back (sides curve toward +Z), widens toward the hem,
// optional ragged hem (o.tatter), trim band + star specks via vertex colours. Vertices are rewritten each frame in place
// (no allocation); normals come from grid neighbours. o: { pos, w, wTop, len, mat (vc material), color, trim, dots, wrap,
//   tatter, seed, base, amp, flare, freq, side }
function cape(B, parent, o) {
  const NX = isLo() ? 6 : isHi() ? 12 : 8, NY = isLo() ? 7 : isHi() ? 16 : 10;
  const W = o.w, WT = o.wTop ?? o.w * 0.72, L = o.len, wrap = o.wrap ?? W * 0.32, seed = o.seed || 0;
  const n = (NX + 1) * (NY + 1);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  const rest = new Float32Array(n * 3), vv = new Float32Array(n);
  const cMain = new THREE.Color(o.color), cTrim = new THREE.Color(o.trim || o.color), cDot = o.dots ? new THREE.Color(o.dots) : null;
  const hem = []; for (let i = 0; i <= NX; i++) hem.push(o.tatter ? 0.72 + 0.28 * hash(i * 7.3 + seed) * (i % 2 ? 1 : 0.6) + (i === 0 || i === NX ? 0.1 : 0) : 1 - 0.06 * Math.pow(Math.abs(i / NX - 0.5) * 2, 2));
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
    const k = j * (NX + 1) + i, u = i / NX, v = j / NY, x = (u - 0.5) * (WT + (W - WT) * Math.pow(v, 0.8));
    const vl = v * Math.min(1, hem[i]);
    rest[k * 3] = x; rest[k * 3 + 1] = -vl * L; rest[k * 3 + 2] = wrap * Math.pow(Math.abs(u - 0.5) * 2, 2) * (1 - v * 0.6);
    vv[k] = vl; uv[k * 2] = u * 3; uv[k * 2 + 1] = vl * 4;
    let c = j === 0 || j >= NY - 1 ? cTrim : cMain;
    if (cDot && j > 1 && j < NY - 1 && hash(k * 3.1 + seed) > 0.86) c = cDot;
    col[k * 3] = c.r; col[k * 3 + 1] = c.g; col[k * 3 + 2] = c.b;
  }
  const idx = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry();
  const pa = new THREE.BufferAttribute(pos, 3), na = new THREE.BufferAttribute(nor, 3);
  pa.setUsage(THREE.DynamicDrawUsage); na.setUsage(THREE.DynamicDrawUsage);
  g.setAttribute('position', pa); g.setAttribute('normal', na); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, -L / 2, 0), L * 0.9 + W);
  g.boundingBox = new THREE.Box3(new THREE.Vector3(-W, -L * 1.05, -L * 0.8), new THREE.Vector3(W, 0.05, L * 0.3));
  B.owned.push(g);
  const mesh = live(M(parent, g, o.mat, o.pos));
  mesh.name = 'cape';
  const base = o.base ?? 0.1, amp = o.amp ?? 0.06, flareK = o.flare ?? 0.5, freq = o.freq || 1.6, side = o.side ?? 1;
  const normals = () => {
    for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) {
      const k = j * (NX + 1) + i, il = i > 0 ? k - 1 : k, ir = i < NX ? k + 1 : k, ju = j > 0 ? k - NX - 1 : k, jd = j < NY ? k + NX + 1 : k;
      const ax = pos[ir * 3] - pos[il * 3], ay = pos[ir * 3 + 1] - pos[il * 3 + 1], az = pos[ir * 3 + 2] - pos[il * 3 + 2];
      const bx = pos[jd * 3] - pos[ju * 3], by = pos[jd * 3 + 1] - pos[ju * 3 + 1], bz = pos[jd * 3 + 2] - pos[ju * 3 + 2];
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const l = Math.hypot(nx, ny, nz) || 1;
      nor[k * 3] = nx / l; nor[k * 3 + 1] = ny / l; nor[k * 3 + 2] = nz / l;
    }
    na.needsUpdate = true;
  };
  let frame = 0; const every = isLo() ? 2 : 1;
  const deform = (t) => {
    const fl = Math.min(1, B.st.speed / 6) * flareK;
    for (let k = 0; k < n; k++) {
      const v = vv[k], x = rest[k * 3], u = x / W;
      const w1 = Math.sin(t * freq + v * 4.2 + u * 3.1 + seed), w2 = Math.sin(t * freq * 1.7 + v * 7 - u * 5 + seed * 2);
      const back = -(base + fl) * L * v * v * 0.9;                 // swing away from the back, more with speed
      const ripple = (w1 * amp + w2 * amp * 0.35) * L * v;
      pos[k * 3] = x * (1 + v * 0.05 * w2) + Math.sin(t * 0.9 + v * 2 + seed) * amp * 0.4 * L * v;
      pos[k * 3 + 1] = rest[k * 3 + 1] * (1 - fl * 0.18 * v);
      pos[k * 3 + 2] = side * (rest[k * 3 + 2] + back + ripple);
    }
    pa.needsUpdate = true;
  };
  deform(0); normals();
  B.up.push((dt, t) => { deform(t); if ((frame++ % every) === 0) normals(); });
  return mesh;
}
// Simple hand: palm + 4 fingers + thumb (normal frame, hangs along -Y from the wrist pivot)
function hand(parent, s, mat, x, o = {}) {
  const k = o.k || 1, claw = o.claw;
  M(parent, G.box(), mat, [0, -0.05 * s * k, 0.005 * s], [0.085 * s * k, 0.1 * s * k, 0.045 * s * k]);
  for (let i = 0; i < 4; i++) {
    const fx = (i - 1.5) * 0.02 * s * k, f = M(parent, G.box(), mat, [fx, -0.125 * s * k, 0.012 * s * k], [0.018 * s * k, 0.06 * s * k, 0.02 * s * k], [0.35, 0, 0]);
    if (claw) spike(parent, [fx, -0.15 * s * k, 0.02 * s * k], [fx, -0.2 * s * k, 0.05 * s * k], 0.009 * s * k, claw, 4);
    void f;
  }
  M(parent, G.box(), mat, [x * 0.048 * s * k, -0.06 * s * k, 0.02 * s * k], [0.02 * s * k, 0.055 * s * k, 0.022 * s * k], [0.3, 0, -x * 0.5]);
}

/* ================================================================== armored humanoid body (shared by 5 bosses) */
// o: { H, w, l (limb thickness), d (depth), arm, leg, mats:{armor, under, skin, trim, glow}, armored, pauldron, faulds, noLegs, noHead }
function humanBody(B, o) {
  const { root } = B;
  const s = o.H / 1.8, w = o.w ?? 1, l = o.l ?? 1, d = o.d ?? 1, al = o.arm ?? 1, ll = o.leg ?? 1;
  const { armor, under, skin, trim, glow } = o.mats;
  const thigh = 0.45 * s * ll, shin = 0.43 * s * ll, hipY = thigh + shin + 0.05 * s;
  const ua = 0.31 * s * al, fa = 0.29 * s * al;
  const { b, v } = skeleton(root, {
    hips: [0, hipY, 0], spine: [0, 0.09 * s, 0], chest: [0, 0.23 * s, 0], neck: [0, 0.32 * s, 0], head: [0, 0.07 * s, 0],
    shL: [0.26 * w * s, 0.25 * s, 0], elL: [0, -ua, 0], handL: [0, -fa, 0],
    shR: [-0.26 * w * s, 0.25 * s, 0], elR: [0, -ua, 0], handR: [0, -fa, 0],
    legL: [0.12 * w * s, -0.04 * s, 0], knL: [0, -thigh, 0], footL: [0, -shin, 0],
    legR: [-0.12 * w * s, -0.04 * s, 0], knR: [0, -thigh, 0], footR: [0, -shin, 0],
    weaponR: [0, -0.1 * s, 0.01 * s], weaponL: [0, -0.1 * s, 0.01 * s],
  });
  const A = o.armored ? armor : under, SD = o.H > 7 ? 2 : 1;
  // pelvis, belt, faulds
  M(b.hips, G.sph(SD), under, [0, 0, 0], [0.18 * w * s, 0.12 * s, 0.13 * d * s]);
  ringXZ(b.hips, 0.19 * w * s, 0.16, trim, [0, 0.05 * s, 0], 20, 1);
  M(b.hips, G.box(), trim, [0, 0.05 * s, 0.135 * d * s], [0.07 * s, 0.06 * s, 0.03 * s]);
  if (o.faulds !== false && o.armored && !o.noLegs) {
    for (let i = 0; i < 7; i++) {
      const a = (i - 3) * 0.55; if (Math.abs(a) > 1.4 && Math.abs(a) < 1.8) continue;
      M(b.hips, G.rbox(), armor, [Math.sin(a) * 0.17 * w * s, -0.09 * s, Math.cos(a) * 0.13 * d * s], [0.09 * s, 0.17 * s, 0.018 * s], [-0.22, a, 0], 'YXZ');
      if (B.hi) M(b.hips, G.box(), trim, [Math.sin(a) * 0.178 * w * s, -0.17 * s, Math.cos(a) * 0.138 * d * s], [0.09 * s, 0.012 * s, 0.02 * s], [-0.22, a, 0], 'YXZ');
    }
  }
  // abdomen
  M(b.spine, G.sph(SD), under, [0, 0.11 * s, 0], [0.16 * w * s, 0.14 * s, 0.12 * d * s]);
  if (o.armored) for (let i = 0; i < 3; i++) M(b.spine, G.rbox(), armor, [0, (0.03 + i * 0.065) * s, 0.105 * d * s], [(0.17 - i * 0.012) * w * s, 0.05 * s, 0.04 * s], [-0.08, 0, 0]);
  // chest + breastplate
  M(b.chest, G.sph(SD), A, [0, 0.15 * s, 0], [0.24 * w * s, 0.18 * s, 0.15 * d * s]);
  if (o.armored) {
    if (B.lo) for (const [, x] of SIDES) M(b.chest, G.box(), armor, [x * 0.095 * w * s, 0.18 * s, 0.11 * d * s], [0.19 * w * s, 0.2 * s, 0.06 * s], [0.05, x * 0.32, 0]);
    else {
      // sculpted cuirass: one smooth shell over the chest + bevelled pec plates + layered abdominal lames
      M(b.chest, G.sph(SD), armor, [0, 0.17 * s, 0.03 * d * s], [0.235 * w * s, 0.19 * s, 0.14 * d * s]);
      for (const [, x] of SIDES) M(b.chest, G.rbox(), armor, [x * 0.09 * w * s, 0.2 * s, 0.125 * d * s], [0.16 * w * s, 0.13 * s, 0.045 * s], [-0.12, x * 0.36, x * 0.08]);
      if (B.hi) for (const [, x] of SIDES) {
        M(b.chest, G.rbox(), trim, [x * 0.09 * w * s, 0.272 * s, 0.13 * d * s], [0.16 * w * s, 0.012 * s, 0.03 * s], [-0.2, x * 0.36, x * 0.08]);
        M(b.chest, G.rbox(), armor, [x * 0.2 * w * s, 0.1 * s, 0.05 * d * s], [0.05 * s, 0.16 * s, 0.14 * d * s], [0, x * 0.2, x * 0.18]);
      }
    }
    M(b.chest, G.rbox(), trim, [0, 0.17 * s, 0.15 * d * s], [0.025 * s, 0.22 * s, 0.02 * s]);
    M(b.chest, G.rbox(), armor, [0, 0.17 * s, -0.12 * d * s], [0.36 * w * s, 0.26 * s, 0.05 * s]);
    ringXZ(b.chest, 0.1 * s, 0.35, trim, [0, 0.31 * s, 0], 16, 0.7);
    if (B.hi) { // gorget + back spine ridge
      M(b.chest, G.tube(0.75, 16), armor, [0, 0.3 * s, 0], [0.12 * s, 0.07 * s, 0.1 * s]);
      for (let i = 0; i < 4; i++) M(b.chest, G.rbox(), trim, [0, (0.08 + i * 0.06) * s, -0.15 * d * s], [0.04 * s, 0.035 * s, 0.03 * s]);
    }
  }
  // neck + head
  seg(b.neck, [0, -0.05 * s, 0], [0, 0.09 * s, 0], 0.06 * s * l, skin);
  const hr = 0.11 * s;
  if (!o.noHead) M(b.head, G.sph(SD), skin, [0, 0.1 * s, 0], [hr * 0.92, hr, hr * 0.98]);
  // arms
  for (const [sd, x] of SIDES) {
    M(b['sh' + sd], G.sph(1), A, [0, 0, 0], 0.085 * s * l);
    limbSeg(v['arm' + sd], [0, 0.02 * s, 0], [0, -ua, 0], 0.066 * s * l, under, 0.85, 0.14);
    if (o.armored) limbSeg(v['arm' + sd], [0, -0.1 * s * al, 0], [0, -ua * 0.85, 0], 0.07 * s * l, armor, 0.9, 0.05);
    M(b['el' + sd], G.sph(B.lo ? 0 : 1), A, [0, 0, 0], 0.056 * s * l);
    limbSeg(b['el' + sd], [0, 0.01 * s, 0], [0, -fa, 0], 0.058 * s * l, under, 0.8, 0.12);
    if (o.armored) {
      limbSeg(b['el' + sd], [0, -0.07 * s * al, 0], [0, -fa + 0.02 * s, 0], 0.066 * s * l, armor, 0.85, 0.06); ringXZ(b['el' + sd], 0.06 * s * l, 0.2, trim, [0, -fa + 0.03 * s, 0], 14);
      if (B.hi) { // vambrace fin + elbow cop
        M(b['el' + sd], G.rbox(), armor, [x * 0.045 * s * l, -fa * 0.45, 0], [0.018 * s, fa * 0.6, 0.05 * s * l], [0, 0, x * 0.06]);
        M(b['el' + sd], G.cone(6), trim, [0, 0.01 * s, -0.05 * s * l], [0.035 * s * l, 0.07 * s, 0.035 * s * l], [-HALF - 0.3, 0, 0]);
      }
    }
    hand(b['hand' + sd], s, o.gauntlet ? armor : skin, x, { k: l * 0.95 * (o.handK || 1), claw: o.claw });
    if (o.pauldron) {
      const pz = o.pauldron;
      M(b['sh' + sd], G.hemi(1), armor, [x * 0.02 * s, 0.02 * s, 0], [0.13 * s * pz, 0.1 * s * pz, 0.12 * s * pz], [0, 0, -x * 0.35]);
      M(b['sh' + sd], G.hemi(1), armor, [x * 0.05 * s, -0.04 * s, 0], [0.12 * s * pz, 0.08 * s * pz, 0.11 * s * pz], [0, 0, -x * 0.7]);
      M(b['sh' + sd], G.tor(0.12, 16), trim, [x * 0.03 * s, 0.0, 0], [0.12 * s * pz, 0.11 * s * pz, 0.12 * s * pz], [HALF, 0, -x * 0.35]);
    }
  }
  // legs
  if (!o.noLegs) for (const [sd] of SIDES) {
    limbSeg(v['leg' + sd], [0, 0.03 * s, 0], [0, -thigh, 0], 0.088 * s * l, under, 0.78, 0.13);
    if (o.armored) limbSeg(v['leg' + sd], [0, -0.05 * s, 0.012 * s], [0, -thigh * 0.82, 0.012 * s], 0.092 * s * l, armor, 0.82, 0.05);
    M(b['kn' + sd], G.sph(1), A, [0, 0, 0.025 * s], 0.062 * s * l);
    limbSeg(b['kn' + sd], [0, 0.01 * s, 0], [0, -shin + 0.05 * s, 0], 0.066 * s * l, under, 0.75, 0.14);
    if (o.armored) {
      limbSeg(b['kn' + sd], [0, -0.05 * s, 0.012 * s], [0, -shin + 0.08 * s, 0.012 * s], 0.074 * s * l, armor, 0.82, 0.05);
      if (B.hi) { // knee cop + greave ridge
        M(b['kn' + sd], G.hemi(1), armor, [0, 0.01 * s, 0.05 * s * l], [0.07 * s * l, 0.06 * s, 0.05 * s * l], [HALF, 0, 0]);
        M(b['kn' + sd], G.rbox(), trim, [0, -shin * 0.45, 0.075 * s * l], [0.02 * s, shin * 0.55, 0.012 * s]);
      }
    }
    M(b['foot' + sd], G.rbox(), o.armored ? armor : under, [0, 0.035 * s, 0.045 * s], [0.1 * s * l, 0.07 * s, 0.25 * s]);
    M(b['foot' + sd], G.cone(5), trim, [0, 0.03 * s, 0.19 * s], [0.045 * s * l, 0.09 * s, 0.03 * s], [HALF, 0, 0]);
  }
  void glow;
  return { b, v, s, hr, hipY, ua, fa, thigh, shin, headC: [0, 0.1 * s, 0] };
}

/* ================================================================== 1. time serpent */
function bSerpent(B) {
  const { kit, root, up, C, st } = B;
  const scaleM = kit.mat(shade(C.primary, 0.16), { metal: 0.55, rough: 0.38, kind: 'scales', rep: 9, rim: 0.5 }), belly = kit.mat(shade(C.secondary, 0.08), { metal: 0.45, rough: 0.45, kind: 'leather', rep: 4, rim: 0.4 });
  const scute = B.lo ? belly : kit.mat('#5e4a28', { metal: 0.5, rough: 0.5, rim: 0 }), dorsal = B.lo ? scaleM : kit.mat('#4e4430', { metal: 0.6, rough: 0.32, kind: 'scales', rep: 5, rim: 0.5 });
  const gold = kit.mat(C.accent, { metal: 0.9, rough: 0.22, kind: 'metal', rep: 2 }), glow = kit.mat(C.glow, { glow: true, ei: 1.5 }), dark = kit.mat(C.skin, { metal: 0.3, rough: 0.7 });
  const hoodM = kit.mat(C.primary, { metal: 0.4, rough: 0.5, double: true }), sand = kit.mat('#e8c878', { glow: true, ei: 0.9, opacity: 0.75 });
  const fang = kit.mat('#f4eee0', { metal: 0.2, rough: 0.3 }), eyeG = B.lo ? glow : kit.mat('#7affe8', { glow: true, ei: 2.3, key: 'eye' });
  const hoodIn = kit.mat('#2a2418', { metal: 0.5, rough: 0.4, double: true, kind: 'scales', rep: 6 });
  // ---- ground coil (root-attached so the animator's hip motion only drives the raised body)
  const coil = piv(root, 'coil');
  const N = 30, TURN = TAU * 1.75, aEnd = -HALF, pts = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, a = aEnd - (1 - t) * TURN, R = 3.0 - t * 2.4, r = 0.26 + 0.6 * t;
    pts.push([Math.cos(a) * R, r + t * 0.95, Math.sin(a) * R, r]);
  }
  // one seamless tapered coil (smooth silhouette instead of a stack of cylinders + ball joints)
  const coilG = taperTube('serpCoil', pts, 16, 3);
  if (B.lo) M(coil, coilG, scaleM);
  else { // dorsal diamond chain + dark outline via vertex colours (reads as patterned scales instead of a plain hose)
    if (!coilG.attributes.color) {
      const NN = coilG.attributes.normal, UV = coilG.attributes.uv, col = new Float32Array(NN.count * 3);
      for (let i = 0; i < NN.count; i++) {
        const ny = NN.getY(i), along = UV.getY(i) * 0.62, tri = Math.abs(along - Math.floor(along) - 0.5) * 2, side = 1 - ny;
        const e = (1 - tri) * 1.05 - side; // > 0 inside the diamond
        const c = e > 0.12 ? [1.55, 1.3, 0.85] : e > -0.08 ? [0.5, 0.45, 0.4] : side > 1.35 ? [0.85, 0.8, 0.72] : [1, 1, 1];
        col[i * 3] = c[0]; col[i * 3 + 1] = c[1]; col[i * 3 + 2] = c[2];
      }
      coilG.setAttribute('color', new THREE.BufferAttribute(col, 3));
    }
    M(coil, coilG, kit.mat(shade(C.primary, 0.2), { metal: 0.55, rough: 0.36, kind: 'scales', rep: 9, rim: 0.5, vc: true, key: 'coilV' }));
  }
  M(coil, taperTube('serpBelly', pts.map((q) => [q[0], q[1] - q[3] * 0.42, q[2], q[3] * 0.72]), 12, 2, 0.55), belly);
  for (let i = 0; i < N; i++) {
    const p = pts[i], q = pts[i + 1];
    if (B.hi && i % 2 === 1) for (const x of [-1, 1]) M(coil, G.cone(4), gold, [q[0] + x * q[3] * 0.3, q[1] + q[3] * 0.82, q[2]], [q[3] * 0.1, q[3] * 0.36, q[3] * 0.1], [0, 0, -x * 0.5]);
    if (i % 2 === 0) M(coil, G.cone(4), gold, [q[0], q[1] + q[3] * 0.95, q[2]], [q[3] * 0.22, q[3] * 0.6, q[3] * 0.22]);
    if (i % 3 === 1) M(coil, G.sph(0), glow, [q[0], q[1] + q[3] * 0.72, q[2]], q[3] * 0.14);
    if (i % 4 === 0) { const ring = M(coil, G.tor(0.14, 16), gold, [p[0], p[1], p[2]], p[3] * 1.04); ring.lookAt(q[0], q[1], q[2]); }
  }
  // tail-tip hourglass rattle
  const tip = piv(coil, 'tailTip', [pts[0][0], pts[0][1] + 0.35, pts[0][2]]);
  M(tip, G.cone(8), gold, [0, 0.22, 0], [0.18, 0.4, 0.18], [PI, 0, 0]); M(tip, G.cone(8), gold, [0, -0.2, 0], [0.18, 0.4, 0.18]);
  M(tip, G.cone(8), sand, [0, 0.15, 0], [0.13, 0.25, 0.13], [PI, 0, 0]); M(tip, G.cyl(1, 10), gold, [0, 0.42, 0], [0.22, 0.05, 0.22]);
  // ---- raised body on the bone chain
  const end = pts[N];
  const { b, v } = skeleton(root, {
    hips: [end[0], end[1], end[2]], spine: [0, 1.6, 0.25], chest: [0, 1.7, 0.35], neck: [0, 1.6, 0.25], head: [0, 1.1, 0.55],
    shL: [0.55, 1.0, 0.3], elL: [0.25, -0.65, 0.35], handL: [0, -0.55, 0.2], shR: [-0.55, 1.0, 0.3], elR: [-0.25, -0.65, 0.35], handR: [0, -0.55, 0.2],
    legL: [0.4, -0.2, 0], knL: [0, -0.4, 0], footL: [0, -0.3, 0], legR: [-0.4, -0.2, 0], knR: [0, -0.4, 0], footR: [0, -0.3, 0],
  });
  // raised body: one smooth tapered tube per bone (joint spheres hide the seams), a continuous flattened belly strip with
  // low-contrast ventral scutes, dorsal diamond plates + gold spines (no glow strips: the clock/eyes carry the glow)
  let segN = 0;
  const chainSeg = (bone, to, r0, r1) => {
    const dy = to[1], dz = to[2], len = Math.hypot(dy, dz), ny = -dz / len, nz = dy / len, tilt = -Math.atan2(dz, dy), id = 'serpB' + (segN++);
    const mid = (k, off) => [0, dy * k + ny * off, dz * k + nz * off];
    M(bone, taperTube(id, [[0, 0, 0, r0], [...mid(0.5, 0.04), (r0 + r1) / 2 * 1.04], [0, dy, dz, r1]], 16, 3), scaleM);
    M(bone, G.sph(1), scaleM, [0, 0, 0], r0 * 0.99);
    M(bone, taperTube(id + 'b', [[...mid(0, r0 * 0.5), r0 * 0.74], [...mid(0.5, (r0 + r1) * 0.27), (r0 + r1) / 2 * 0.76], [...mid(1, r1 * 0.5), r1 * 0.74]], 12, 2, 0.5), belly);
    const nS = B.lo ? 0 : B.hi ? 5 : 3;
    for (let i = 0; i < nS; i++) { const k = (i + 0.5) / nS, r = r0 + (r1 - r0) * k; M(bone, G.tor(0.08, 14, 4), scute, mid(k, r * 0.52), [r * 0.66, r * 0.2, r * 0.66], [tilt, 0, 0]); }
    for (let i = 0; i < 3; i++) {
      const k = (i + 0.5) / 3, r = r0 + (r1 - r0) * k;
      if (!B.lo) M(bone, G.oct(), dorsal, mid(k, -r * 0.93), [r * 0.34, len / 6, r * 0.14], [tilt, 0, 0]);
      spike(bone, mid(k, -r * 0.9), [0, dy * k - ny * r * 1.5, dz * k - nz * r * 1.5 - 0.1], r * 0.14, gold, 4);
      if (B.hi) for (const x of [-1, 1]) M(bone, G.sph(0), glow, [x * r * 0.72, dy * k - ny * r * 0.62, dz * k - nz * r * 0.62], r * 0.06);
    }
    ringXZ(bone, r0 * 1.02, 0.08, gold, [0, 0.05, 0], 18);
  };
  chainSeg(b.hips, [0, 1.6, 0.25], 0.86, 0.8);
  chainSeg(b.spine, [0, 1.7, 0.35], 0.8, 0.7);
  chainSeg(b.chest, [0, 1.6, 0.25], 0.7, 0.58);
  chainSeg(b.neck, [0, 1.1, 0.55], 0.58, 0.48);
  // ---- cobra hood with a living clock face
  const hood = piv(b.neck, 'hood', [0, 0.25, -0.18]); hood.rotation.x = 0.42;
  const HP = [[0, 0.9, 0], [0, -0.3, 0], [0.9, 0.05, -0.05], [1.55, 0.6, -0.12], [1.7, 1.3, -0.15], [1.35, 2.0, -0.12], [0.7, 2.35, -0.06], [0, 2.4, 0],
    [-0.7, 2.35, -0.06], [-1.35, 2.0, -0.12], [-1.7, 1.3, -0.15], [-1.55, 0.6, -0.12], [-0.9, 0.05, -0.05], [0, -0.3, 0]];
  M(hood, membraneGeo('serpentHood', HP, fan(HP.length)), hoodM);
  for (let i = 2; i < HP.length - 1; i++) seg(hood, [HP[i][0], HP[i][1], HP[i][2] - 0.02], [HP[i + 1][0], HP[i + 1][1], HP[i + 1][2] - 0.02], 0.045, gold, 1, 5);
  const clock = piv(hood, 'clock', [0, 1.25, 0.08]);
  M(clock, G.tor(0.05, 40), glow, [0, 0, 0], 1.05); M(clock, G.tor(0.03, 40), gold, [0, 0, 0], 0.82);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; M(clock, G.box(), i % 3 ? gold : glow, [Math.cos(a) * 0.93, Math.sin(a) * 0.93, 0.02], [0.05, i % 3 ? 0.14 : 0.22, 0.04], [0, 0, a + HALF]); }
  const hMin = piv(clock, 'hMin'), hHour = piv(clock, 'hHour');
  M(hMin, G.box(), glow, [0, 0.38, 0.05], [0.05, 0.76, 0.03]); M(hHour, G.box(), gold, [0, 0.25, 0.06], [0.08, 0.5, 0.03]);
  M(clock, G.oct(), glow, [0, 0, 0.08], 0.09);
  kit.halo(clock, [0, 0, 0.12], 1.5, C.glow, { opacity: 0.18, pulse: 0.1 });
  // inner hood: darker scale lining in front of the membrane + gold scale arcs (high)
  if (!B.lo) M(hood, membraneGeo('serpentHoodIn', HP.map((q) => [q[0] * 0.86, 0.15 + q[1] * 0.86, q[2] + 0.04]), fan(HP.length)), hoodIn);
  if (B.hi) for (let r = 0; r < 3; r++) for (let i = 0; i < 9; i++) {
    const a = PI * (0.1 + i / 8 * 0.8), R = 1.55 - r * 0.2;
    M(hood, G.rbox(), gold, [Math.cos(a) * R * (r ? 0.95 : 1), 1.25 + Math.sin(a) * R * 0.72 - 0.05, 0.06], [0.11, 0.07, 0.03], [0, 0, a - HALF]);
  }
  // ---- head (scaled up so it reads against the hood)
  const H = piv(b.head, 'headS'); H.scale.setScalar(1.22);
  M(H, G.sph(1), scaleM, [0, 0.15, 0.35], [0.55, 0.42, 0.85]);
  M(H, G.sph(1), scaleM, [0, 0.08, 0.95], [0.4, 0.27, 0.55]);
  for (const x of [-1, 1]) {
    M(H, G.box(), gold, [x * 0.3, 0.42, 0.6], [0.16, 0.08, 0.6], [0.15, x * 0.25, 0]);
    glowEye(B, H, [x * 0.34, 0.34, 0.8], 0.085, eyeG, { rot: [0.1, x * 0.55, 0], halo: 4.5, op: 0.35, sx: 1.5, sy: 0.7 });
    M(H, G.rbox(), gold, [x * 0.3, 0.44, 0.84], [0.2, 0.05, 0.12], [0.35, x * 0.45, -x * 0.25]); // brow ridge
    spike(H, [x * 0.28, 0.42, 0.1], [x * 0.55, 0.9, -1.0], 0.1, gold, 6);
    spike(H, [x * 0.42, 0.2, 0.0], [x * 0.85, 0.35, -0.6], 0.06, gold, 5);
    spike(H, [x * 0.16, -0.06, 1.25], [x * 0.16, -0.5, 1.3], 0.06, fang, 5);
  }
  M(H, G.oct(), glow, [0, 0.55, 0.45], [0.1, 0.16, 0.06]);
  const jaw = piv(H, 'jaw', [0, -0.08, 0.15]);
  M(jaw, G.sph(1), belly, [0, -0.08, 0.5], [0.42, 0.13, 0.8]);
  for (let i = 0; i < 5; i++) for (const x of [-1, 1]) spike(jaw, [x * 0.27, -0.02, 0.3 + i * 0.17], [x * 0.25, 0.12, 0.32 + i * 0.17], 0.03, fang, 4);
  M(jaw, G.box(), glow, [0, 0.03, 0.55], [0.36, 0.03, 0.6]);
  // ---- hood claws (arm bones)
  const claw = shapeGeo('sickle', [[0, -0.05], [0.35, -0.12], [0.7, -0.05], [0.95, 0.22], [0.7, 0.08], [0.35, 0.05], [0, 0.06]], 0.06, 0.01);
  for (const [sd] of SIDES) {
    M(b['sh' + sd], G.sph(1), gold, [0, 0, 0], 0.2);
    seg(v['arm' + sd], [0, 0, 0], [sd === 'L' ? 0.25 : -0.25, -0.65, 0.35], 0.15, scaleM, 0.8);
    M(b['el' + sd], G.sph(0), gold, [0, 0, 0], 0.13);
    seg(b['el' + sd], [0, 0, 0], [0, -0.55, 0.2], 0.12, scaleM, 0.7);
    ringXZ(b['el' + sd], 0.12, 0.25, glow, [0, -0.3, 0.1], 12);
    for (let k = 0; k < 3; k++) M(b['hand' + sd], claw, gold, [0, 0, 0], 0.55, [-0.3 + k * 0.35, -HALF, -1.1], 'YXZ');
  }
  // ---- time rings + orbiting hourglasses
  const rings = piv(root, 'timeRings', [0, 4.0, 0.4]);
  const r1 = piv(rings, 'r1'), r2 = piv(rings, 'r2');
  r1.rotation.set(HALF + 0.35, 0, 0); r2.rotation.set(HALF - 0.4, 0.5, 0);
  M(r1, G.tor(0.012, 64), glow, [0, 0, 0], 3.3); M(r2, G.tor(0.01, 64), gold, [0, 0, 0], 3.7);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; M(r1, G.box(), gold, [Math.cos(a) * 3.3, Math.sin(a) * 3.3, 0], [0.14, 0.14, 0.14]); M(r2, G.oct(), glow, [Math.cos(a + 0.5) * 3.7, Math.sin(a + 0.5) * 3.7, 0], 0.1); }
  const glasses = [];
  for (let i = 0; i < 3; i++) {
    const g = piv(root, 'hourglass' + i);
    M(g, G.cone(8), gold, [0, 0.28, 0], [0.22, 0.5, 0.22], [PI, 0, 0]); M(g, G.cone(8), gold, [0, -0.28, 0], [0.22, 0.5, 0.22]);
    M(g, G.cone(8), sand, [0, -0.25, 0], [0.16, 0.32, 0.16]); M(g, G.cyl(1, 10), gold, [0, 0.55, 0], [0.26, 0.05, 0.26]); M(g, G.cyl(1, 10), gold, [0, -0.55, 0], [0.26, 0.05, 0.26]);
    M(g, G.cyl(1, 6), sand, [0, 0, 0], [0.018, 0.5, 0.018]); // falling sand stream
    if (!B.lo) for (const a of [0, 2.1, 4.2]) seg(g, [Math.cos(a) * 0.24, 0.55, Math.sin(a) * 0.24], [Math.cos(a) * 0.24, -0.55, Math.sin(a) * 0.24], 0.018, gold, 1, 6);
    glasses.push(g);
  }
  up.push((dt, t) => {
    const k = st.phase;
    coil.scale.x = coil.scale.z = 1 + Math.sin(t * 1.2) * 0.012;
    tip.rotation.z = Math.sin(t * 12) * 0.25 * (k > 1 ? 1.6 : 1); tip.rotation.y += dt * 1.5;
    jaw.rotation.x = 0.12 + Math.max(0, Math.sin(t * 1.7)) * 0.22 + (k - 1) * 0.06;
    hMin.rotation.z -= dt * 1.4 * k; hHour.rotation.z -= dt * 0.12 * k;
    r1.rotation.z += dt * 0.5 * k; r2.rotation.z -= dt * 0.35 * k; rings.position.y = 4.0 + Math.sin(t * 0.8) * 0.2;
    for (let i = 0; i < 3; i++) { const a = t * 0.45 + i * TAU / 3; const g = glasses[i]; g.position.set(Math.cos(a) * 4.1, 5.2 + Math.sin(t * 1.3 + i) * 0.4, Math.sin(a) * 4.1); g.rotation.z = Math.sin(t + i) * 0.4; g.rotation.y += dt; }
  });
  return { bones: b, radius: 2.7, headBone: b.head, headTop: 0.9 };
}

/* ================================================================== 2. world-eating machine */
function bWalker(B) {
  const { kit, root, up, C, st } = B;
  const hull = kit.mat(C.primary, { metal: 0.85, rough: 0.35, kind: 'armor', rep: 3, rim: 0.6 }), dark = kit.mat(C.secondary, { metal: 0.7, rough: 0.5, kind: 'metal', rep: 3, rim: 0.6 });
  const rust = kit.mat(C.accent, { metal: 0.75, rough: 0.45, kind: 'metal', rep: 2 }), glow = kit.mat(C.glow, { glow: true, ei: 1.7 }), pad = kit.mat(C.skin, { metal: 0.4, rough: 0.8, kind: 'leather', rep: 3 });
  const steel = kit.mat('#d0d4dc', { metal: 0.95, rough: 0.18, kind: 'metal', rep: 2 }), core = kit.mat(C.glow, { glow: true, ei: 2.2, key: 'core' });
  const grate = B.lo ? dark : kit.mat('#141518', { metal: 0.9, rough: 0.35, rim: 0.5 }), smoke = kit.mat('#3a3634', { metal: 0, rough: 1, opacity: 0.38, rim: 0 });
  const rock = kit.mat('#5a4a3a', { metal: 0.05, rough: 0.95, flat: true }), lamp = kit.mat('#fff0c0', { glow: true, ei: 2.4 });
  const { b, v } = skeleton(root, {
    hips: [0, 3.7, -1.2], spine: [0, 0.2, 1.0], chest: [0, 0.1, 1.0], neck: [0, 0.2, 1.1], head: [0, 0, 0.5],
    shL: [1.5, -0.3, 0.2], elL: [0.7, -1.3, 0.5], handL: [-0.1, -1.75, 0.2], shR: [-1.5, -0.3, 0.2], elR: [-0.7, -1.3, 0.5], handR: [0.1, -1.75, 0.2],
    legL: [1.4, -0.2, -0.2], knL: [0.7, -1.3, -0.6], footL: [-0.1, -1.55, 0.1], legR: [-1.4, -0.2, -0.2], knR: [-0.7, -1.3, -0.6], footR: [0.1, -1.55, 0.1],
  });
  // ---- hull
  M(b.hips, G.sph(1), hull, [0, 0.35, -0.2], [1.6, 1.15, 1.5]);
  for (let i = 0; i < 4; i++) M(b.hips, G.box(), dark, [0, 1.1 - i * 0.05, -0.9 + i * 0.5], [2.2 - i * 0.1, 0.18, 0.42], [0.25 - i * 0.12, 0, 0]);
  for (const [, x] of SIDES) { M(b.hips, G.box(), rust, [x * 1.35, 0.3, -0.2], [0.25, 1.1, 1.8]); for (let i = 0; i < 3; i++) M(b.hips, G.cyl(1, 8), steel, [x * 1.5, 0.6 - i * 0.35, -0.2], [0.08, 0.06, 0.08], [0, 0, HALF]); }
  M(b.spine, G.sph(1), hull, [0, 0.3, 0], [1.75, 1.25, 1.4]);
  for (let i = 0; i < 5; i++) M(b.spine, G.box(), rust, [0, 1.35, -0.8 + i * 0.4], [0.5, 0.12, 0.3]);
  // front drum
  seg(b.chest, [0, 0.2, -0.5], [0, 0.2, 1.3], 1.65, hull, 1.0, 16);
  for (let i = 0; i < 4; i++) { const r = M(b.chest, G.tor(0.06, 32), i % 2 ? rust : dark, [0, 0.2, -0.3 + i * 0.5], 1.68); void r; }
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; M(b.chest, G.box(), dark, [Math.cos(a) * 1.68, 0.2 + Math.sin(a) * 1.68, 0.45], [0.18, 0.18, 1.6], [0, 0, a]); }
  for (const [, x] of SIDES) {
    spike(b.chest, [x * 0.8, 1.55, 1.0], [x * 0.85, 1.6, 1.7], 0.2, lamp, 8);
    M(b.chest, G.cyl(1, 10), dark, [x * 0.8, 1.55, 0.95], [0.26, 0.3, 0.26], [HALF, 0, 0]);
    // pipes
    seg(b.chest, [x * 1.2, 1.2, -0.4], [x * 1.5, 0.6, 1.2], 0.1, rust, 1, 6);
    seg(b.spine, [x * 1.1, 1.0, -0.6], [x * 1.3, 0.2, 1.0], 0.09, steel, 1, 6);
  }
  // smokestacks
  const embers = [];
  const stacks = [[0.75, -0.2, 2.6], [-0.75, -0.2, 2.6], [0, -0.75, 3.0]];
  for (let i = 0; i < stacks.length; i++) {
    const [x, z, hgt] = stacks[i];
    seg(b.spine, [x, 1.1, z], [x, 1.1 + hgt, z], 0.3, dark, 0.85, 10);
    ringXZ(b.spine, 0.27, 0.25, rust, [x, 1.1 + hgt, z], 14); ringXZ(b.spine, 0.31, 0.2, rust, [x, 1.6, z], 14);
    M(b.spine, G.disc(12), glow, [x, 1.1 + hgt - 0.02, z], 0.22, [-HALF, 0, 0]);
    for (let k = 0; k < 3; k++) { const e = live(M(b.spine, G.ico(0), glow, [x, 1.1 + hgt, z], 0.08)); embers.push([e, x, z, 1.1 + hgt, k / 3 + i * 0.17]); }
  }
  // ---- maw (head bone): outer ring, two counter-rotating grinder rings, furnace core
  const H = b.head;
  M(H, G.tor(0.14, 40, 8), rust, [0, 0, 0], 1.55);
  M(H, G.tor(0.09, 40), dark, [0, 0, -0.15], 1.42);
  const g1 = piv(H, 'grinder1', [0, 0, -0.05]), g2 = piv(H, 'grinder2', [0, 0, -0.35]);
  for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; M(g1, G.cone(4), steel, [Math.cos(a) * 1.25, Math.sin(a) * 1.25, 0], [0.13, 0.5, 0.08], [0, 0, a + HALF]); }
  M(g1, G.tor(0.1, 32), dark, [0, 0, 0], 1.42);
  for (let i = 0; i < 11; i++) { const a = i / 11 * TAU + 0.2; M(g2, G.cone(4), steel, [Math.cos(a) * 0.85, Math.sin(a) * 0.85, 0], [0.11, 0.42, 0.07], [0, 0, a + HALF]); }
  M(g2, G.tor(0.12, 28), rust, [0, 0, 0], 1.02);
  const furnace = live(M(H, G.disc(24), core, [0, 0, -0.7], 1.05));
  M(H, G.hemi(1), core, [0, 0, -0.75], [0.7, 0.7, 0.5], [-HALF, 0, 0]);
  // furnace grate: dark bars + ring in front of the core, so the glow reads as heat behind metal (not a flat white disc)
  for (let i = -3; i <= 3; i++) M(H, G.box(), grate, [i * 0.22, 0, -0.55], [0.07, Math.sqrt(Math.max(0.05, 1 - (i * 0.22) ** 2)) * 1.9, 0.08]);
  M(H, G.tor(0.08, 32), grate, [0, 0, -0.55], 0.98);
  kit.halo(H, [0, 0, -0.2], 3.4, C.glow, { opacity: 0.32, pulse: 0.22 });
  // crane mandibles
  const mand = [];
  for (const [, x] of SIDES) {
    const m0 = piv(H, 'mandible', [x * 1.65, 0.3, -0.1]);
    seg(m0, [0, 0, 0], [x * 0.6, -0.4, 1.0], 0.13, hull, 0.8, 6);
    const m1 = piv(m0, 'mandTip', [x * 0.6, -0.4, 1.0]);
    M(m1, G.sph(0), rust, [0, 0, 0], 0.16);
    seg(m1, [0, 0, 0], [-x * 0.5, -0.6, 0.6], 0.1, hull, 0.6, 6);
    spike(m1, [-x * 0.5, -0.6, 0.6], [-x * 0.85, -0.9, 0.55], 0.08, steel, 4);
    mand.push([m0, m1, x]);
  }
  // debris being sucked into the maw (head-local spiral)
  const debris = [];
  for (let i = 0; i < 10; i++) debris.push([live(M(H, G.ico(0), rock, [0, 0, 3], 0.25)), i / 10, hash(i) * TAU, 0.2 + hash(i + 3) * 0.25]);
  // ---- hull detail (high): rivet rows, glowing vent slits, warning lamps, hanging cables
  const lamps = [];
  if (!B.lo) for (const [, x] of SIDES) {
    for (let i = 0; i < 4; i++) M(b.hips, G.box(), glow, [x * 1.49, 0.75 - i * 0.22, 0.35], [0.03, 0.06, 0.5], [0, 0, 0]);
    lamps.push(live(M(b.chest, G.sph(0), lamp, [x * 1.3, 1.25, 1.35], 0.09)));
  }
  if (B.hi) {
    for (const [, x] of SIDES) for (let i = 0; i < 7; i++) {
      M(b.hips, G.sph(0), steel, [x * 1.495, 0.85 - (i % 2) * 0.9, -0.9 + Math.floor(i / 2) * 0.55], 0.045);
      M(b.chest, G.sph(0), steel, [Math.cos(i / 7 * PI) * 1.7 * x, 0.2 + Math.sin(i / 7 * PI) * 1.7, 1.28], 0.05);
    }
    for (let i = 0; i < 6; i++) M(b.spine, G.rbox(), dark, [(i - 2.5) * 0.5, 1.42, 0.55], [0.36, 0.08, 0.8], [0.1, 0, 0]);
  }
  const cables = B.hi ? tendrils(B, b.chest, [{ p: [0.9, -1.2, 0.6], rx: 0.2 }, { p: [-0.9, -1.2, 0.6], rx: 0.2 }, { p: [0.3, -1.4, -0.2] }], { mat: dark, len: 1.5, r: 0.08, segs: 4, amp: 0.12, speed: 1.6 }) : null;
  void cables;
  const puffs = [];
  if (B.hi) for (let i = 0; i < stacks.length; i++) for (let k = 0; k < 2; k++) puffs.push([live(M(b.spine, G.sph(1), smoke, [0, 0, 0], 0.3)), stacks[i], k / 2 + i * 0.21]);
  // ---- legs: front = arm bones, hind = leg bones (mechanical struts, pistons, pads)
  const leg = (upperV, el, end, elPos, endPos) => {
    seg(upperV, [0, 0, 0], elPos, 0.44, hull, 0.78, B.lo ? 8 : 10);
    if (!B.lo) { // armoured thigh shell + hydraulic ram
      const ang = Math.atan2(elPos[0], -elPos[1]);
      M(upperV, G.rbox(), dark, [elPos[0] * 0.45, elPos[1] * 0.45, elPos[2] * 0.45 - 0.18], [0.62, 1.25, 0.2], [0.25, 0, ang]);
      seg(upperV, [-0.2, 0.1, -0.35], [elPos[0] * 0.8 - 0.1, elPos[1] * 0.8, elPos[2] * 0.8 - 0.3], 0.13, dark, 1, 8);
      seg(upperV, [elPos[0] * 0.45 - 0.15, elPos[1] * 0.45, elPos[2] * 0.45 - 0.33], [elPos[0] * 0.8 - 0.1, elPos[1] * 0.8, elPos[2] * 0.8 - 0.3], 0.085, steel, 1, 8);
    }
    seg(upperV, [0.25, 0.2, 0], [elPos[0] + 0.2, elPos[1] * 0.6, elPos[2] * 0.6], 0.12, steel, 1, 6);
    M(upperV, G.box(), rust, [elPos[0] * 0.5, elPos[1] * 0.5, elPos[2] * 0.5 + 0.25], [0.5, 0.8, 0.12]);
    M(el, G.sph(1), dark, [0, 0, 0], 0.5); ringXZ(el, 0.51, 0.18, rust, [0, 0, 0], 16);
    seg(el, [0, 0, 0], endPos, 0.38, hull, 0.72, B.lo ? 8 : 10);
    if (!B.lo) M(el, G.rbox(), rust, [endPos[0] * 0.45, endPos[1] * 0.45, endPos[2] * 0.45 + 0.3], [0.5, 1.0, 0.14], [-0.1, 0, Math.atan2(endPos[0], -endPos[1])]);
    seg(el, [0, -0.3, 0.2], [endPos[0], endPos[1] * 0.6, endPos[2] + 0.25], 0.09, steel, 1, 6);
    M(end, G.cyl(1.0, 12), pad, [0, -0.4, 0.1], [0.62, 0.5, 0.62]);
    M(end, G.tor(0.12, 20), rust, [0, -0.15, 0.1], [0.6, 0.6, 0.5], [HALF, 0, 0]);
    for (let i = -1; i <= 1; i++) spike(end, [i * 0.3, -0.5, 0.45], [i * 0.38, -0.6, 1.05], 0.1, steel, 4);
  };
  for (const [sd] of SIDES) {
    M(b['sh' + sd], G.sph(1), dark, [0, 0, 0], 0.55);
    leg(v['arm' + sd], b['el' + sd], b['hand' + sd], [sd === 'L' ? 0.7 : -0.7, -1.3, 0.5], [sd === 'L' ? -0.1 : 0.1, -1.75, 0.2]);
    M(v['leg' + sd], G.sph(1), dark, [0, 0, 0], 0.6);
    leg(v['leg' + sd], b['kn' + sd], b['foot' + sd], [sd === 'L' ? 0.7 : -0.7, -1.3, -0.6], [sd === 'L' ? -0.1 : 0.1, -1.55, 0.1]);
  }
  up.push((dt, t) => {
    const k = st.phase;
    g1.rotation.z += dt * 1.6 * k; g2.rotation.z -= dt * 2.4 * k;
    if (!st.tinted) core.emissiveIntensity = core.userData.baseEI * (0.75 + Math.max(0, Math.sin(t * 4)) * 0.5);
    furnace.rotation.z += dt * 0.5;
    for (const [m0, m1, x] of mand) { m0.rotation.y = x * (0.15 + Math.sin(t * 2.2) * 0.2); m1.rotation.y = -x * (0.2 + Math.sin(t * 2.2 + 0.5) * 0.3); }
    for (let i = 0; i < lamps.length; i++) lamps[i].visible = Math.sin(t * 3.2 + i * PI) > -0.3;
    for (const [pm, sk, o0] of puffs) { const ph = (t * 0.28 + o0) % 1; pm.position.set(sk[0] + Math.sin(t + o0 * 7) * 0.2 * ph, 1.1 + sk[2] + 0.3 + ph * 2.4, sk[1] - ph * 0.6); pm.scale.setScalar((0.25 + ph * 0.75) * (1 - ph * ph * ph * ph)); }
    for (const e of embers) { const ph = (t * 0.5 + e[4]) % 1; e[0].position.set(e[1] + Math.sin(t * 3 + e[4] * 9) * 0.15, e[3] + ph * 1.6, e[2]); e[0].scale.setScalar(0.12 * (1 - ph) + 0.01); }
    for (const d of debris) {
      const ph = (t * 0.22 * (0.8 + 0.4 * k) + d[1]) % 1, a = d[2] + ph * 7, R = 3.2 * (1 - ph) + 0.2;
      d[0].position.set(Math.cos(a) * R, Math.sin(a) * R * 0.7, 4.5 * (1 - ph) - 0.3);
      d[0].rotation.x += dt * 2; d[0].rotation.y += dt * 1.5; d[0].scale.setScalar(d[3] * Math.min(1, (1 - ph) * 3));
    }
  });
  return { bones: b, radius: 2.8, headBone: b.head, headTop: 1.6 };
}

/* ================================================================== 3. Kara Sancak — mirror-dark leader */
function bDarkLeader(B) {
  const { kit, root, up, C, st } = B;
  const armor = kit.mat(C.primary, { metal: 0.85, rough: 0.28, kind: 'armor', rep: 3 }), under = kit.mat(C.secondary, { metal: 0.3, rough: 0.65, kind: 'fabric', rep: 6 });
  const silver = kit.mat(C.accent, { metal: 0.95, rough: 0.2, kind: 'metal', rep: 2 }), glow = kit.mat(C.glow, { glow: true, ei: 1.6 }), skin = kit.mat(C.skin, { rough: 0.7, kind: 'leather', rep: 4 });
  const mirror = kit.mat('#d8d4ee', { metal: 1, rough: 0.05, env: 1.4 }), banner = kit.mat('#2b1240', { rough: 0.8, double: true, kind: 'fabric', rep: 3 });
  const capeV = kit.mat('#ffffff', { rough: 0.82, metal: 0.05, double: true, vc: true, kind: 'fabric', rep: 2, key: 'cape' });
  const visor = kit.mat('#d68bff', { glow: true, ei: 2.1, key: 'visor' });
  const bodyR = humanBody(B, { H: 5.2, w: 1.15, l: 1.12, d: 1.05, mats: { armor, under, skin, trim: silver, glow }, armored: true, pauldron: 1.35, gauntlet: true, noHead: true, claw: silver });
  const { b, s, hr } = bodyR;
  // great helm with glowing cross visor and mirror crest
  const hc = [0, 0.1 * s, 0];
  seg(b.head, [0, hc[1] - hr * 0.95, 0], [0, hc[1] + hr * 0.55, 0], hr * 1.05, armor, 0.97, 12);
  M(b.head, G.hemi(1), armor, [0, hc[1] + hr * 0.55, 0], [hr * 1.02, hr * 0.6, hr * 1.02]);
  M(b.head, G.box(), visor, [0, hc[1] + hr * 0.1, hr * 1.04], [hr * 1.5, hr * 0.12, 0.03 * s]);
  M(b.head, G.box(), glow, [0, hc[1] - hr * 0.2, hr * 1.04], [hr * 0.12, hr * 0.8, 0.03 * s]);
  for (const [, x] of SIDES) kit.halo(b.head, [x * hr * 0.45, hc[1] + hr * 0.1, hr * 1.12], hr * 1.1, C.glow, { opacity: 0.4, ph: x });
  if (!B.lo) { // faceted cheek guards + brow plate
    for (const [, x] of SIDES) M(b.head, G.rbox(), armor, [x * hr * 0.7, hc[1] - hr * 0.35, hr * 0.62], [hr * 0.35, hr * 0.7, hr * 0.5], [0.1, x * 0.5, x * 0.15]);
    M(b.head, G.rbox(), silver, [0, hc[1] + hr * 0.3, hr * 0.95], [hr * 1.5, hr * 0.12, hr * 0.2], [-0.25, 0, 0]);
  }
  for (let i = 0; i < 5; i++) M(b.head, G.oct(), mirror, [0, hc[1] + hr * (1.0 + Math.sin(i / 4 * PI) * 0.35), hr * (0.6 - i * 0.35)], [0.015 * s, (0.09 - Math.abs(i - 2) * 0.012) * s, 0.04 * s], [-0.5 + i * 0.25, 0, 0]);
  for (const [, x] of SIDES) spike(b.head, [x * hr * 0.9, hc[1] + hr * 0.4, -hr * 0.1], [x * hr * 1.6, hc[1] + hr * 1.3, -hr * 0.7], hr * 0.12, silver, 5);
  // armor glow seams
  for (const [, x] of SIDES) seg(b.chest, [x * 0.02 * s, 0.06 * s, 0.155 * s], [x * 0.17 * s, 0.27 * s, 0.13 * s], 0.006 * s, glow, 1, 4);
  M(b.chest, G.oct(), glow, [0, 0.2 * s, 0.17 * s], [0.04 * s, 0.06 * s, 0.02 * s]);
  // tattered cape
  cape(B, b.chest, { pos: [0, 0.31 * s, -0.17 * s], w: 0.78 * s, wTop: 0.44 * s, len: 1.12 * s, mat: capeV, color: '#1a0f28', trim: '#5a2a8a', tatter: true, seed: 1, base: 0.1, amp: 0.05, flare: 0.5 });
  if (B.hi) { // layered pauldron spikes + chest mirror emblem
    for (const [sd, x] of SIDES) for (let i = 0; i < 3; i++) spike(b['sh' + sd], [x * (0.04 + i * 0.03) * s, 0.08 * s, (i - 1) * 0.05 * s], [x * (0.12 + i * 0.05) * s, (0.26 - i * 0.04) * s, (i - 1) * 0.08 * s], 0.018 * s, i === 1 ? silver : armor, 5);
    M(b.chest, G.oct(), mirror, [0, 0.21 * s, 0.168 * s], [0.07 * s, 0.1 * s, 0.015 * s]);
  }
  // corrupted banner spear (weaponR: grip at origin, +Z forward)
  const wp = piv(b.weaponR, 'bannerSpear'); wp.rotation.x = -0.15;
  seg(wp, [0, 0, -0.85 * s], [0, 0, 1.25 * s], 0.017 * s, armor, 1, 8);
  for (const z of [-0.2, 0.15, 1.0]) M(wp, G.cyl(1, 8), silver, [0, 0, z * s], [0.026 * s, 0.05 * s, 0.026 * s], [HALF, 0, 0]);
  M(wp, shapeGeo('kspearHead', [[0, -0.05], [0.25, -0.1], [0.55, 0], [0.25, 0.1], [0, 0.05]], 0.03, 0.006), mirror, [0, 0, 1.25 * s], s * 0.9, [0, -HALF, 0]);
  M(wp, shapeGeo('kspearGlow', [[0, -0.02], [0.4, 0], [0, 0.02]], 0.035), glow, [0, 0, 1.3 * s], s * 0.9, [0, -HALF, 0]);
  for (const [, x] of SIDES) spike(wp, [0, 0, 1.22 * s], [0, x * 0.18 * s, 1.1 * s], 0.012 * s, silver, 4);
  M(wp, G.box(), silver, [0, -0.01 * s, 1.08 * s], [0.02 * s, 0.03 * s, 0.03 * s]);
  // banner hangs from the shaft (strips wave around the X axis of each pivot → rotate cloth plane to YZ)
  const bh = piv(wp, 'bannerHang', [0, 0, 0.72 * s]); bh.rotation.y = HALF;
  const flag = cloth(B, bh, { pos: [0, -0.015 * s, 0], w: 0.62 * s, len: 0.55 * s, strips: 3, segs: 3, mat: banner, trim: glow, tatter: true, thick: 0.01 * s, base: 0, amp: 0.12, flare: 0.2, freq: 2.4, seed: 5 });
  const emb = piv(flag[1][1], 'emblem', [0, -0.06 * s, 0.012 * s]);
  M(emb, G.tor(0.12, 20), glow, [0, 0, 0], 0.08 * s);
  for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; M(emb, G.cone(4), glow, [Math.cos(a) * 0.06 * s, Math.sin(a) * 0.06 * s, 0], [0.012 * s, 0.05 * s, 0.006 * s], [0, 0, a - HALF]); }
  // void orb in the left hand
  const orb = piv(b.handL, 'darkOrb', [0, -0.16 * s, 0.07 * s]);
  M(orb, G.sph(1), kit.mat('#05020a', { metal: 1, rough: 0.1 }), [0, 0, 0], 0.06 * s);
  const orbShell = live(M(orb, G.ico(1), kit.mat(C.glow, { glow: true, ei: 1.4, opacity: 0.45 }), [0, 0, 0], 0.085 * s));
  // cracked mirror halo
  const halo = piv(b.head, 'mirrorHalo', [0, hc[1] + hr * 0.4, -hr * 1.5]);
  for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; M(halo, G.arc(0.06, TAU / 5 - 0.25, 6), i % 2 ? mirror : glow, [0, 0, 0], 0.35 * s, [0, 0, a]); }
  for (let i = 0; i < 4; i++) M(halo, G.oct(), mirror, [Math.cos(i * 1.7) * 0.42 * s, Math.sin(i * 1.7) * 0.42 * s, 0], [0.02 * s, 0.05 * s, 0.006 * s], [0, 0, i]);
  // orbiting mirror shards
  const shardM = kit.mat('#5a4c78', { metal: 1, rough: 0.12, env: 1.0, rim: 1.2 });
  const ring = piv(root, 'mirrorShards', [0, 0.62 * 5.2, 0]);
  const shards = [];
  for (let i = 0; i < 7; i++) {
    const p = piv(ring, 'shard' + i);
    const m = live(M(p, G.oct(), shardM, [0, 0, 0], [0.06 * s, 0.17 * s, 0.02 * s]));
    M(m, G.oct(), glow, [0, 0, 0], [1.12, 1.06, 0.4]);
    shards.push([p, m, i / 7 * TAU, hash(i) * 0.6]);
  }
  up.push((dt, t) => {
    const k = st.phase, R = (0.55 + 0.12 * (k - 1)) * s;
    ring.rotation.y += dt * (0.6 + 0.35 * (k - 1));
    for (const [p, m, a, h] of shards) { p.position.set(Math.cos(a) * R, Math.sin(t * 1.4 + a * 3) * 0.12 * s + h * 0.3 * s - 0.1 * s, Math.sin(a) * R); m.rotation.y += dt * 2; m.rotation.z = Math.sin(t + a) * 0.4; }
    halo.rotation.z += dt * 0.25 * (k > 2 ? -2 : 1);
    orbShell.rotation.y += dt * 2.5; orbShell.scale.setScalar(0.085 * s * (1 + Math.sin(t * 5) * 0.08));
    emb.rotation.z = Math.sin(t * 2.4) * 0.12;
  });
  return { bones: b, radius: 1.6, headBone: b.head, headTop: hc[1] + hr * 1.6 };
}

/* ================================================================== 4. Hiçdev — void titan */
function bVoidTitan(B) {
  const { kit, root, up, C, st } = B;
  const obs = kit.mat(shade(C.primary, 0.1), { metal: 0.55, rough: 0.4, flat: true, kind: 'carbon', rep: 3, rim: 1.4 }), voidM = kit.mat(C.secondary, { metal: 0.2, rough: 0.9, emissive: '#1a0a33', ei: 0.6, kind: 'leather', rep: 3 });
  const plate = kit.mat(shade(C.accent, 0.22), { metal: 0.75, rough: 0.38, flat: true, kind: 'hex', rep: 2 }), glow = kit.mat(C.glow, { glow: true, ei: 1.6 });
  const capeV = kit.mat('#ffffff', { rough: 0.85, metal: 0.05, double: true, vc: true, kind: 'fabric', rep: 2, key: 'cape' }), eyeG = B.lo ? glow : kit.mat('#c9a2ff', { glow: true, ei: 2.2, key: 'eye' });
  const black = kit.mat('#000000', { metal: 1, rough: 0.12 }), star = kit.mat('#e6d8ff', { glow: true, ei: 1.6 });
  const disk = kit.mat('#7a3cff', { glow: true, ei: 1.25, opacity: 0.62, double: true }), diskHot = kit.mat('#c58cff', { glow: true, ei: 1.5, opacity: 0.75, double: true, key: 'diskHot' });
  const bodyR = humanBody(B, { H: 9.4, w: 1.38, l: 1.5, d: 1.15, arm: 1.22, leg: 0.95, mats: { armor: obs, under: voidM, skin: obs, trim: plate, glow }, armored: true, pauldron: 1.5, faulds: true, noHead: true, handK: 1.25, claw: obs });
  const { b, v, s, hr } = bodyR;
  // chest void hole: black sphere + accretion disk + glow rim
  const hole = piv(b.chest, 'voidHole', [0, 0.17 * s, 0.13 * s]);
  M(hole, G.sph(2), black, [0, 0, 0], 0.085 * s);
  M(hole, G.tor(0.12, 36), glow, [0, 0, 0], 0.095 * s);
  const acc = live(M(hole, G.tor(0.32, 40, 4), disk, [0, 0, 0], [0.16 * s, 0.16 * s, 0.008 * s], [0.3, 0, 0]));
  if (!B.lo) M(acc, G.tor(0.16, 40, 4), diskHot, [0, 0, 0], [0.7, 0.7, 1.2]); // thin hot inner band (the outer disk stays a deep violet)
  kit.halo(hole, [0, 0, -0.02 * s], 0.34 * s, C.glow, { opacity: 0.3, pulse: 0.2 });
  M(hole, G.tor(0.18, 36), plate, [0, 0, -0.01 * s], 0.115 * s); // dark metal socket ring around the void
  const motes = [];
  for (let i = 0; i < 6; i++) motes.push([live(M(hole, G.ico(0), star, [0, 0, 0], 0.008 * s)), i / 6 * TAU, 0.12 + hash(i) * 0.08]);
  // glowing void cracks across the body
  const crack = (bone, a, c) => seg(bone, a, c, 0.007 * s, glow, 0.6, 4);
  crack(b.chest, [0.08 * s, 0.05 * s, 0.14 * s], [0.18 * s, 0.25 * s, 0.1 * s]); crack(b.chest, [-0.05 * s, 0.02 * s, 0.15 * s], [-0.19 * s, 0.22 * s, 0.1 * s]);
  crack(b.spine, [0.06 * s, 0.03 * s, 0.11 * s], [-0.04 * s, 0.18 * s, 0.11 * s]);
  for (const [sd, x] of SIDES) {
    crack(b['el' + sd], [x * 0.03 * s, -0.04 * s, 0.05 * s], [-x * 0.02 * s, -0.3 * s, 0.05 * s]);
    crack(v['leg' + sd], [0, -0.05 * s, 0.09 * s], [x * 0.03 * s, -0.35 * s, 0.08 * s]);
    M(b['hand' + sd], G.sph(1), black, [0, -0.07 * s, 0.035 * s], 0.035 * s);
    M(b['hand' + sd], G.tor(0.15, 18), glow, [0, -0.07 * s, 0.04 * s], 0.04 * s);
    // shoulder monolith shards
    spike(b['sh' + sd], [x * 0.03 * s, 0.05 * s, 0], [x * 0.12 * s, 0.32 * s, -0.04 * s], 0.045 * s, obs, 4);
    spike(b['sh' + sd], [x * 0.06 * s, 0.03 * s, 0.05 * s], [x * 0.2 * s, 0.2 * s, 0.07 * s], 0.03 * s, plate, 4);
  }
  // head: hollow ring crown with a single void eye, floating horn shards
  const hc = [0, 0.1 * s, 0];
  M(b.head, G.ico(1), obs, [0, hc[1] - hr * 0.2, -hr * 0.15], [hr * 0.85, hr * 0.9, hr * 0.8]);
  M(b.head, G.tor(0.14, 32), plate, [0, hc[1] + hr * 0.2, hr * 0.2], hr * 1.05);
  M(b.head, G.sph(1), black, [0, hc[1] + hr * 0.2, hr * 0.35], hr * 0.45);
  const eyeRim = M(b.head, G.tor(0.12, 28), eyeG, [0, hc[1] + hr * 0.2, hr * 0.4], hr * 0.5);
  void eyeRim;
  M(b.head, G.sph(1), eyeG, [0, hc[1] + hr * 0.2, hr * 0.62], [hr * 0.12, hr * 0.12, hr * 0.05]); // pinpoint pupil-star
  kit.halo(b.head, [0, hc[1] + hr * 0.2, hr * 0.7], hr * 1.5, C.glow, { opacity: 0.34 });
  if (!B.lo) runeRing(b.head, hr * 1.9, 18, glow, [0, hc[1] + hr * 0.5, -hr * 0.9], hr * 0.16);
  const horns = piv(b.head, 'horns', [0, hc[1] + hr * 1.3, 0]);
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.45; M(horns, G.oct(), i === 2 ? glow : obs, [Math.sin(a) * hr * 0.9, Math.cos(a) * hr * 0.4, -hr * 0.2], [hr * 0.14, hr * (0.7 - Math.abs(i - 2) * 0.15), hr * 0.14], [0, 0, -a]); }
  // floating obsidian plates around the torso
  const plates = [];
  // the orbiting plates are flat mirrors: rougher, dimmer-env variants so a plate turning into the sun can't flash a bloom star
  const obsF = B.lo ? obs : kit.mat(shade(C.primary, 0.1), { metal: 0.5, rough: 0.5, flat: true, env: 0.4, key: 'obsF' }), plateF = B.lo ? plate : kit.mat(shade(C.accent, 0.22), { metal: 0.6, rough: 0.5, flat: true, env: 0.4, key: 'plateF' });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * TAU + 0.3, p = piv(b.spine, 'plate' + i, [Math.cos(a) * 0.3 * s, (0.05 + (i % 3) * 0.12) * s, Math.sin(a) * 0.24 * s]);
    M(p, G.box(), i % 2 ? obsF : plateF, [0, 0, 0], [0.09 * s, 0.13 * s, 0.015 * s], [0, -a + HALF, 0]);
    plates.push([p, a, i]);
  }
  // debris ring around the waist
  const belt = piv(b.hips, 'debrisRing', [0, 0.02 * s, 0]);
  for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; M(belt, i % 3 ? G.ico(0) : G.oct(), i % 4 ? obs : glow, [Math.cos(a) * 0.42 * s, Math.sin(i * 2.1) * 0.03 * s, Math.sin(a) * 0.42 * s], (0.018 + hash(i) * 0.02) * s); }
  // void tabards (front + back) hanging from the belt — real cloth silhouette for the giant
  cape(B, b.hips, { pos: [0, -0.02 * s, -0.15 * s], w: 0.36 * s, wTop: 0.3 * s, len: 0.42 * s, mat: capeV, color: '#0d0a16', trim: '#6a3cff', tatter: true, seed: 4, base: 0.05, amp: 0.05, flare: 0.3 });
  if (!B.lo) cape(B, b.hips, { pos: [0, -0.02 * s, 0.15 * s], w: 0.26 * s, wTop: 0.2 * s, len: 0.36 * s, mat: capeV, color: '#0d0a16', trim: '#6a3cff', tatter: true, seed: 8, base: 0.04, amp: 0.04, flare: 0.25, side: -1 });
  // void tendrils from the back (high) / wisps (medium, low)
  const tGlow = B.hi ? kit.mat(C.glow, { glow: true, ei: 0.85, key: 'tendrilGlow' }) : glow; // dim rings/tips (a full-strength tip bloomed into a white star)
  if (B.hi) tendrils(B, b.chest, [-1.5, -0.5, 0.5, 1.5].map((k) => ({ p: [k * 0.07 * s, 0.25 * s, -0.15 * s], rx: -2.3, rz: k * 0.35 })), { mat: voidM, glow: tGlow, tip: tGlow, len: 0.6 * s, r: 0.03 * s, segs: 6, amp: 0.25, speed: 1.1, curl: 0.12, seed: 2 });
  const wisps = [];
  if (!B.hi) for (let i = 0; i < 4; i++) { const w = piv(b.chest, 'wisp' + i, [(i - 1.5) * 0.08 * s, 0.25 * s, -0.16 * s]); M(w, G.cone(5), kit.mat(C.glow, { glow: true, ei: 1.2, opacity: 0.5 }), [0, 0.12 * s, -0.04 * s], [0.03 * s, 0.25 * s, 0.03 * s], [-0.5, 0, 0]); wisps.push(w); }
  up.push((dt, t) => {
    const k = st.phase;
    acc.rotation.z += dt * 1.8 * k; hole.rotation.z = Math.sin(t * 0.5) * 0.2;
    for (const m of motes) { const a = m[1] + t * 2.2 * k; m[0].position.set(Math.cos(a) * m[2] * s, Math.sin(a) * m[2] * s * 0.35, Math.sin(a * 0.5) * 0.02 * s); }
    horns.position.y = hc[1] + hr * 1.3 + Math.sin(t * 1.2) * hr * 0.12; horns.rotation.y = Math.sin(t * 0.4) * 0.2;
    for (const [p, a, i] of plates) { const r = (0.3 + 0.02 * (k - 1) + Math.sin(t * 1.3 + i) * 0.01) * s; p.position.x = Math.cos(a) * r; p.position.z = Math.sin(a) * r * 0.8; p.position.y = (0.05 + (i % 3) * 0.12) * s + Math.sin(t * 1.7 + i * 1.3) * 0.012 * s; }
    belt.rotation.y += dt * 0.5 * k;
    for (let i = 0; i < wisps.length; i++) { wisps[i].rotation.x = Math.sin(t * 2 + i) * 0.3; wisps[i].scale.y = 1 + Math.sin(t * 3 + i * 2) * 0.25; }
  });
  return { bones: b, radius: 2.6, headBone: b.head, headTop: hc[1] + hr * 2.0 };
}

/* ================================================================== 5. hive empress */
function bEmpress(B) {
  const { kit, root, up, C, st } = B;
  const chitin = kit.mat(C.primary, { metal: 0.5, rough: 0.25, kind: 'chitin', rep: 4 }), amber = kit.mat(C.secondary, { metal: 0.45, rough: 0.3, kind: 'scales', rep: 5 });
  const gold = kit.mat(C.accent, { metal: 0.85, rough: 0.22, kind: 'metal', rep: 2 }), glow = kit.mat(C.glow, { glow: true, ei: 1.6 }), leg = kit.mat(C.skin, { metal: 0.35, rough: 0.5, kind: 'carbon', rep: 3 });
  const eyeM = kit.mat('#0e1a06', { metal: 0.6, rough: 0.08, flat: true, env: 1.4, emissive: C.glow, ei: 0.55, rim: 2.2 }), eggM = kit.mat('#d8ff7a', { glow: true, ei: 1.0, opacity: 0.8 });
  const wingM = kit.mat('#e8d488', { glow: true, ei: 0.42, opacity: 0.5, double: true, metal: 0.2, rough: 0.2 }), veinM = kit.mat(C.accent, { glow: true, ei: 0.85 });
  const eyeG = B.lo ? glow : kit.mat(C.glow, { glow: true, ei: 2.0, key: 'eye' });
  const { b, v } = skeleton(root, {
    hips: [0, 2.4, -0.3], spine: [0, 0.5, 0.25], chest: [0, 0.8, 0.1], neck: [0, 0.75, 0.05], head: [0, 0.3, 0.1],
    shL: [0.55, 0.55, 0.1], elL: [0.25, -0.8, 0.3], handL: [0, -0.85, 0.15], shR: [-0.55, 0.55, 0.1], elR: [-0.25, -0.8, 0.3], handR: [0, -0.85, 0.15],
    legL: [0.55, -0.15, -0.2], knL: [0.75, 0.7, -0.4], footL: [0.35, -2.95, -0.2], legR: [-0.55, -0.15, -0.2], knR: [-0.75, 0.7, -0.4], footR: [-0.35, -2.95, -0.2],
  });
  // thorax / torso
  M(b.hips, G.sph(1), chitin, [0, 0, 0.1], [0.88, 0.64, 0.8]);
  M(b.hips, G.hemi(1), amber, [0, 0.15, 0.1], [0.65, 0.4, 0.62]);
  M(b.spine, G.sph(1), chitin, [0, 0.25, 0], [0.5, 0.45, 0.42]);
  for (let i = 0; i < 3; i++) M(b.spine, G.tor(0.12, 18), i % 2 ? gold : amber, [0, 0.05 + i * 0.22, 0], [0.48 - i * 0.03, 0.4 - i * 0.03, 0.3], [HALF, 0, 0]);
  M(b.chest, G.sph(1), chitin, [0, 0.35, 0], [0.72, 0.58, 0.52]);
  for (const [, x] of SIDES) M(b.chest, G.hemi(1), amber, [x * 0.25, 0.42, 0.22], [0.3, 0.3, 0.22], [-1.2, x * 0.4, 0]);
  M(b.chest, G.oct(), glow, [0, 0.38, 0.45], [0.08, 0.14, 0.05]);
  for (let i = 0; i < 4; i++) spike(b.chest, [0, 0.6 - i * 0.15, -0.38], [0, 0.85 - i * 0.12, -0.75], 0.07, gold, 4);
  // ---- abdomen chain behind
  const abd = []; let p = piv(b.hips, 'abd0', [0, 0.15, -0.55]);
  const AR = [1.2, 1.42, 1.3, 1.02, 0.66], AO = [[0, 0.3, -1.12], [0, 0.05, -1.2], [0, -0.18, -1.08], [0, -0.3, -0.9]];
  for (let i = 0; i < AR.length; i++) {
    const r = AR[i];
    M(p, G.sph(1), i % 2 ? chitin : amber, [0, 0, -r * 0.5], [r * 0.95, r * 0.8, r * 0.75]);
    M(p, G.tor(0.08, 20), i % 2 ? amber : chitin, [0, 0, -r * 0.05], [r * 0.92, r * 0.78, r * 0.9]);
    if (i < 4) for (let k = 0; k < 3; k++) M(p, G.sph(0), eggM, [(k - 1) * r * 0.45, -r * 0.62, -r * 0.5], r * 0.2);
    abd.push(p);
    if (i < AO.length) p = piv(p, 'abd' + (i + 1), AO[i]);
  }
  spike(p, [0, -0.1, -0.4], [0, -0.45, -1.3], 0.18, gold, 6);
  M(p, G.sph(0), glow, [0, -0.25, -0.75], 0.1);
  if (!B.lo) for (let i = 0; i < abd.length - 1; i++) { // dorsal carapace spines + glowing spiracles along the abdomen
    const r = AR[i];
    for (const x of [-1, 0, 1]) spike(abd[i], [x * r * 0.35, r * 0.62, -r * 0.45], [x * r * 0.5, r * (x ? 0.95 : 1.15), -r * 0.75], r * 0.07, x ? amber : gold, 4);
    for (const x of [-1, 1]) M(abd[i], G.sph(0), glow, [x * r * 0.86, 0, -r * 0.5], [r * 0.05, r * 0.08, r * 0.08]);
  }
  // ---- head
  const H = b.head;
  M(H, G.sph(1), chitin, [0, 0.15, 0.1], [0.36, 0.44, 0.42]);
  // faceted compound eyes: glossy dark lens with an inner glow and a soft halo (no white blobs)
  for (const [, x] of SIDES) {
    M(H, G.ico(B.hi ? 2 : 1), eyeM, [x * 0.24, 0.24, 0.24], [0.17, 0.24, 0.15]);
    M(H, G.sph(0), eyeG, [x * 0.25, 0.25, 0.3], [0.07, 0.11, 0.05]);
    kit.halo(H, [x * 0.26, 0.25, 0.36], 0.42, C.glow, { opacity: 0.35, ph: x });
  }
  for (let i = 0; i < 3; i++) M(H, G.sph(0), glow, [(i - 1) * 0.08, 0.52, 0.3], 0.035);
  const crest = shapeGeo('empressCrest', [[-0.9, 0], [-0.75, 0.6], [-0.45, 0.35], [-0.3, 1.05], [-0.1, 0.55], [0, 1.4], [0.1, 0.55], [0.3, 1.05], [0.45, 0.35], [0.75, 0.6], [0.9, 0]], 0.06, 0.015);
  M(H, crest, gold, [0, 0.45, -0.12], 0.75, [-0.35, 0, 0]);
  M(H, G.tor(0.1, 20), amber, [0, 0.48, 0.0], [0.36, 0.36, 0.3], [HALF + 0.3, 0, 0]);
  for (let i = 0; i < 5; i++) M(H, G.oct(), glow, [(i - 2) * 0.2, 0.62 + (i % 2) * 0.08, -0.08], 0.045);
  const mands = [];
  for (const [, x] of SIDES) {
    const m = piv(H, 'mand', [x * 0.12, -0.12, 0.38]);
    spike(m, [0, 0, 0], [-x * 0.12, -0.18, 0.28], 0.06, gold, 4);
    mands.push([m, x]);
    const ant = piv(H, 'antenna', [x * 0.12, 0.5, 0.25]);
    seg(ant, [0, 0, 0], [x * 0.25, 0.5, 0.25], 0.025, leg, 0.7, 5); seg(ant, [x * 0.25, 0.5, 0.25], [x * 0.55, 0.75, -0.2], 0.018, leg, 0.6, 5);
    M(ant, G.sph(0), glow, [x * 0.55, 0.75, -0.2], 0.045);
    mands.push([ant, x * 0.3]);
  }
  // ---- mantis arms (arm bones) with serrated scythes
  const scythe = shapeGeo('mantisScythe', [[0, -0.05], [0.4, -0.12], [0.9, -0.1], [1.4, 0.05], [1.7, 0.35], [1.35, 0.15], [1.2, 0.2], [1.05, 0.08], [0.85, 0.14], [0.65, 0.04], [0.4, 0.08], [0, 0.06]], 0.05, 0.01);
  for (const [sd, x] of SIDES) {
    M(b['sh' + sd], G.sph(1), amber, [0, 0, 0], 0.2);
    limbSeg(v['arm' + sd], [0, 0, 0], [x * 0.25, -0.8, 0.3], 0.18, chitin, 0.75, 0.16, 8);
    M(b['el' + sd], G.sph(1), gold, [0, 0, 0], 0.15);
    limbSeg(b['el' + sd], [0, 0, 0], [0, -0.85, 0.15], 0.15, chitin, 0.7, 0.14, 8);
    M(b['el' + sd], scythe, gold, [x * 0.04, -0.1, 0.05], 1.25, [0, -HALF, -HALF - 0.15], 'YXZ');
    spike(b['hand' + sd], [0, 0, 0], [0, -0.3, 0.15], 0.05, gold, 4);
    // small inner arms on the chest
    const sa = piv(b.chest, 'smallArm' + sd, [x * 0.35, 0.15, 0.3]);
    seg(sa, [0, 0, 0], [x * 0.15, -0.35, 0.25], 0.05, leg, 0.8, 5); seg(sa, [x * 0.15, -0.35, 0.25], [0, -0.55, 0.45], 0.04, leg, 0.6, 5);
    mands.push([sa, x * 0.5]);
  }
  // ---- walking legs: bone pair (rear) + 2 extra pairs on hips (animated by updaters)
  const insectLeg = (upperV, kn, foot, kp, fp) => {
    limbSeg(upperV, [0, 0, 0], kp, 0.2, leg, 0.7, 0.18, B.lo ? 6 : 8);
    if (!B.lo) M(upperV, G.rbox(), chitin, [kp[0] * 0.5, kp[1] * 0.5 + 0.06, kp[2] * 0.5], [0.16, 0.62, 0.2], [0, 0, -Math.atan2(kp[0], kp[1])]);
    M(kn, G.sph(B.lo ? 0 : 1), amber, [0, 0, 0], 0.17);
    if (!B.lo) spike(kn, [0, 0.05, 0], [kp[0] * 0.12, 0.55, -0.1], 0.07, gold, 4);
    limbSeg(kn, [0, 0, 0], [fp[0], fp[1] + 0.3, fp[2]], 0.15, chitin, 0.35, 0.1, B.lo ? 6 : 8);
    if (B.hi) for (let i = 1; i < 4; i++) spike(kn, [fp[0] * i / 4, (fp[1] + 0.3) * i / 4, fp[2] * i / 4], [fp[0] * i / 4 - 0.12 * Math.sign(fp[0] || 1), (fp[1] + 0.3) * i / 4 + 0.12, fp[2] * i / 4 + 0.1], 0.03, gold, 4);
    M(foot, G.cone(5), gold, [0, 0.15, 0], [0.08, 0.32, 0.08], [PI, 0, 0]);
  };
  for (const [sd, x] of SIDES) { M(v['leg' + sd], G.sph(0), amber, [0, 0, 0], 0.16); insectLeg(v['leg' + sd], b['kn' + sd], b['foot' + sd], [x * 0.75, 0.7, -0.4], [x * 0.35, -2.95, -0.2]); }
  const extra = [];
  for (const [zOff, ph] of [[0.45, 0], [0.12, 1.6]]) for (const [, x] of SIDES) {
    const cx = piv(b.hips, 'leg+', [x * 0.5, -0.05, zOff]);
    const kx = [x * 0.72, 0.62, zOff * 0.6], fx = [x * 0.4, -2.97, 0.2];
    limbSeg(cx, [0, 0, 0], kx, 0.16, leg, 0.7, 0.16, B.lo ? 6 : 8);
    const kn = piv(cx, 'knee+', kx); M(kn, G.sph(B.lo ? 0 : 1), amber, [0, 0, 0], 0.14);
    if (!B.lo) spike(kn, [0, 0.04, 0], [x * 0.08, 0.45, -0.08], 0.055, gold, 4);
    limbSeg(kn, [0, 0, 0], fx, 0.12, chitin, 0.35, 0.1, B.lo ? 6 : 8);
    M(kn, G.cone(5), gold, [fx[0], fx[1] + 0.12, fx[2]], [0.05, 0.25, 0.05], [PI, 0, 0]);
    extra.push([cx, ph + (x > 0 ? 0 : PI)]);
  }
  // ---- four wings with glowing veins
  const WP = [[0, 0, 0], [0.5, 0.35, 0], [1.4, 1.1, 0], [2.3, 1.9, 0], [2.6, 2.4, 0], [2.1, 2.1, 0], [1.3, 1.3, 0], [0.5, 0.3, 0]];
  const wings = [];
  for (const [, x] of SIDES) for (const [yy, sc, ph] of [[0.65, 1, 0], [0.4, 0.75, 0.7]]) {
    const P = WP.map((q) => [q[0] * x * sc, q[1] * sc, 0]);
    const w = piv(b.chest, 'wing', [x * 0.22, yy, -0.38]); w.rotation.set(-0.35, x * 0.55, 0);
    M(w, membraneGeo('empWing' + x + sc, P, fan(P.length)), wingM);
    seg(w, P[0], P[4], 0.03 * sc, veinM, 0.3, 4); seg(w, P[1], P[3], 0.02 * sc, veinM, 0.3, 4); seg(w, P[0], P[6], 0.02 * sc, veinM, 0.5, 4);
    if (B.hi) { seg(w, P[1], P[5], 0.014 * sc, veinM, 0.4, 4); seg(w, P[2], P[6], 0.012 * sc, veinM, 0.5, 4); seg(w, P[6], P[3], 0.01 * sc, veinM, 0.5, 4); }
    wings.push([w, x, ph]);
  }
  up.push((dt, t) => {
    const k = st.phase, fl = k > 1 ? 14 : 2.2;
    for (const [w, x, ph] of wings) { w.rotation.y = x * (0.55 + Math.sin(t * fl + ph) * (k > 1 ? 0.25 : 0.1)); w.rotation.z = x * Math.sin(t * fl + ph + 0.5) * 0.12; }
    for (let i = 0; i < abd.length; i++) { abd[i].rotation.y = Math.sin(t * 1.1 - i * 0.5) * 0.06; abd[i].rotation.x = Math.sin(t * 0.9 - i * 0.4) * 0.04; }
    for (const [m, x] of mands) m.rotation.y = x * (0.15 + Math.sin(t * 3 + x) * 0.15);
    const gait = Math.min(1, st.speed / 3) * 0.35 + 0.04;
    for (const [cx, ph] of extra) { cx.rotation.x = Math.sin(t * 6 + ph) * gait; cx.rotation.z = Math.max(0, Math.sin(t * 6 + ph + HALF)) * gait * 0.4; }
  });
  return { bones: b, radius: 2.4, headBone: b.head, headTop: 1.4 };
}

/* ================================================================== 6. Tufan — storm colossus */
function bStorm(B) {
  const { kit, root, up, C, st } = B;
  const rock = kit.mat(shade(C.primary, 0.14), { metal: 0.15, rough: 0.85, flat: true, kind: 'rock', rep: 3, rim: 1.3 }), rock2 = kit.mat(C.secondary, { metal: 0.15, rough: 0.9, flat: true, kind: 'rock', rep: 4 });
  const pale = kit.mat(C.accent, { metal: 0.5, rough: 0.4, kind: 'metal', rep: 2 }), glow = kit.mat(C.glow, { glow: true, ei: 1.8 }), skin = kit.mat(shade(C.skin, 0.1), { metal: 0.1, rough: 0.8, flat: true, kind: 'rock', rep: 3 });
  const slate = !B.hi ? rock : kit.mat(shade(C.primary, 0.32), { metal: 0.2, rough: 0.7, flat: true, kind: 'rock', rep: 2, rim: 1.1 }); // weathered top faces of the big slabs
  // clouds: no rim / almost no env so the puffs read as vapour, not soap bubbles
  const cloud = kit.mat('#6e7a8c', { metal: 0, rough: 1, opacity: 0.6, double: true, rim: 0, env: 0.12 }), cloud2 = kit.mat('#b4c0d0', { metal: 0, rough: 1, opacity: 0.4, double: true, rim: 0, env: 0.12 });
  const stormCore = kit.mat('#2c3442', { metal: 0.1, rough: 0.9, opacity: 0.55, double: true, emissive: '#1a3a50', ei: 0.5, key: 'stormCore' });
  const bolt = kit.mat('#bff4ff', { glow: true, ei: 2.3 }), eyeG = B.lo ? glow : kit.mat('#9ff0ff', { glow: true, ei: 2.2, key: 'eye' });
  const bodyR = humanBody(B, { H: 10.6, w: 1.45, l: 1.45, d: 1.15, arm: 1.15, mats: { armor: rock, under: rock2, skin, trim: pale, glow }, armored: true, pauldron: 0, noLegs: true, noHead: true, handK: 1.3 });
  const { b, s, hr, hipY } = bodyR;
  // lightning veins
  const vein = (bone, pts) => { for (let i = 0; i < pts.length - 1; i++) seg(bone, pts[i], pts[i + 1], 0.006 * s, glow, 1, 4); };
  vein(b.chest, [[0.02 * s, 0.05 * s, 0.155 * s], [0.07 * s, 0.13 * s, 0.15 * s], [0.04 * s, 0.2 * s, 0.155 * s], [0.13 * s, 0.28 * s, 0.12 * s]]);
  vein(b.chest, [[-0.03 * s, 0.07 * s, 0.155 * s], [-0.09 * s, 0.16 * s, 0.15 * s], [-0.05 * s, 0.24 * s, 0.15 * s]]);
  vein(b.spine, [[0, 0.02 * s, 0.115 * s], [0.04 * s, 0.1 * s, 0.11 * s], [-0.02 * s, 0.18 * s, 0.115 * s]]);
  // massive rock slabs over the torso: pec boulders, a hunched back ridge, abdomen blocks (breaks the banded mannequin read)
  if (!B.lo) {
    const IB = B.hi ? 1 : 0;
    for (const [, x] of SIDES) {
      M(b.chest, G.ico(IB), rock, [x * 0.1 * s, 0.2 * s, 0.1 * s], [0.13 * s, 0.1 * s, 0.075 * s], [0.2, x * 0.3, x * 0.1]);
      M(b.chest, G.ico(IB), slate, [x * 0.2 * s, 0.27 * s, -0.02 * s], [0.1 * s, 0.07 * s, 0.11 * s], [0, 0, -x * 0.4]); // trapezius rock
      M(b.spine, G.ico(0), rock, [x * 0.07 * s, 0.1 * s, 0.09 * s], [0.07 * s, 0.06 * s, 0.045 * s], [0, x * 0.3, 0]);
      M(b.hips, G.ico(0), rock2, [x * 0.13 * s, -0.04 * s, 0.04 * s], [0.09 * s, 0.07 * s, 0.1 * s], [0, 0, x * 0.3]);
    }
    M(b.chest, G.ico(IB), slate, [0, 0.24 * s, -0.12 * s], [0.25 * s, 0.14 * s, 0.1 * s], [0.25, 0, 0]); // hunched back
    for (let i = 0; i < 5; i++) spike(b.chest, [(i - 2) * 0.07 * s, 0.3 * s, -0.15 * s], [(i - 2) * 0.1 * s, (0.42 + (2 - Math.abs(i - 2)) * 0.04) * s, -0.24 * s], 0.03 * s, i % 2 ? rock2 : rock, 4);
    vein(b.chest, [[0.17 * s, 0.22 * s, 0.09 * s], [0.2 * s, 0.15 * s, 0.1 * s], [0.16 * s, 0.07 * s, 0.11 * s]]);
    vein(b.chest, [[-0.15 * s, 0.25 * s, 0.1 * s], [-0.2 * s, 0.17 * s, 0.09 * s]]);
    for (const [sd, x] of SIDES) { vein(b['el' + sd], [[x * 0.04 * s, -0.04 * s, 0.05 * s], [x * 0.02 * s, -0.14 * s, 0.065 * s], [x * 0.05 * s, -0.24 * s, 0.05 * s]]); M(b['el' + sd], G.ico(0), rock, [x * 0.02 * s, -0.12 * s, -0.02 * s], [0.08 * s, 0.13 * s, 0.075 * s]); } // rock forearm guards
  }
  // head: stony face, glowing eyes, cloud crown + lightning crown
  const hc = [0, 0.1 * s, 0], hd = piv(b.head, 'headS'); hd.scale.setScalar(1.3); // bigger head reads on the 11 m giant
  M(hd, G.ico(1), skin, [0, hc[1], 0], [hr * 0.9, hr * 1.0, hr * 0.95]);
  M(hd, G.box(), rock2, [0, hc[1] + hr * 0.3, hr * 0.7], [hr * 1.4, hr * 0.2, hr * 0.4]);
  for (const [, x] of SIDES) glowEye(B, hd, [x * hr * 0.35, hc[1] + hr * 0.12, hr * 0.86], hr * 0.11, eyeG, { sx: 1.5, sy: 0.6, rot: [0, x * 0.3, x * -0.15], halo: 5, op: 0.4, slit: false });
  if (!B.lo) M(hd, G.rbox(), rock, [0, hc[1] + hr * 0.4, hr * 0.66], [hr * 1.5, hr * 0.28, hr * 0.42], [-0.3, 0, 0]); // heavy brow
  M(hd, G.box(), glow, [0, hc[1] - hr * 0.45, hr * 0.85], [hr * 0.5, hr * 0.05, hr * 0.04]);
  const puffs = [];
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; const pp = piv(hd, 'puff' + i, [Math.cos(a) * hr * 1.1, hc[1] + hr * (0.8 + hash(i) * 0.5), Math.sin(a) * hr * 0.9 - hr * 0.2]); M(pp, G.sph(1), i % 2 ? cloud : cloud2, [0, 0, 0], hr * (0.45 + hash(i + 4) * 0.3)); puffs.push([pp, i]); }
  const zig = shapeGeo('zigBolt', [[0, 0], [0.12, 0.4], [0.04, 0.42], [0.18, 0.85], [-0.02, 0.38], [0.06, 0.36], [-0.05, 0]], 0.04);
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.5; M(hd, zig, bolt, [Math.sin(a) * hr * 0.75, hc[1] + hr * 0.75, Math.cos(a) * hr * 0.5 - hr * 0.1], hr * (1.1 - Math.abs(i - 2) * 0.18), [0, a, -a * 0.6]); }
  // floating boulder pauldrons
  const boulders = [], puffsM = [];
  for (const [sd, x] of SIDES) {
    const bp = piv(b['sh' + sd], 'boulder', [x * 0.04 * s, 0.09 * s, 0]);
    M(bp, G.ico(1), rock, [0, 0, 0], [0.16 * s, 0.11 * s, 0.14 * s]);
    M(bp, G.ico(0), slate, [x * 0.09 * s, 0.06 * s, -0.03 * s], 0.065 * s);
    if (B.hi) M(bp, G.ico(0), rock2, [-x * 0.05 * s, 0.07 * s, 0.05 * s], 0.045 * s);
    vein(bp, [[-x * 0.05 * s, 0.03 * s, 0.1 * s], [0, 0.07 * s, 0.09 * s], [x * 0.06 * s, 0.04 * s, 0.08 * s]]);
    boulders.push([bp, x]);
    // thunder orb in each fist
    M(b['hand' + sd], G.ico(1), glow, [0, -0.08 * s, 0.03 * s], 0.05 * s);
    kit.halo(b['hand' + sd], [0, -0.08 * s, 0.03 * s], 0.28 * s, C.glow, { opacity: 0.4, pulse: 0.3, ph: x * 2 });
    if (B.hi) for (let i = 0; i < 4; i++) { const pp = piv(b['sh' + sd], 'mantle' + i, [x * (0.0 + i * 0.05) * s, (0.16 + (i % 2) * 0.04) * s, (i - 1.5) * 0.07 * s]); M(pp, G.sph(1), i % 2 ? cloud : cloud2, [0, 0, 0], (0.1 + hash(i + x) * 0.05) * s); puffsM.push([pp, i + (x > 0 ? 4 : 0)]); }
  }
  const orbShell = [];
  for (const [sd] of SIDES) orbShell.push(live(M(b['hand' + sd], G.ico(0), kit.mat(C.glow, { glow: true, ei: 1.5, opacity: 0.35 }), [0, -0.08 * s, 0.03 * s], 0.075 * s)));
  // lightning spiral around the right forearm
  M(b.elR, helixGeo('armSpiral', 3, 1, 1, 0.06), glow, [0, -0.03 * s, 0], [0.085 * s, 0.24 * s, 0.085 * s]);
  // ---- tornado lower body (hangs from the hips down to the ground)
  const funnel = piv(b.hips, 'funnel', [0, -0.05 * s, 0]);
  const FH = hipY - 0.05 * s - 0.08, rings = [];
  for (let i = 0; i < 9; i++) {
    const t = i / 8, y = -FH * (1 - t) - 0.0, r = 0.35 + Math.pow(t, 1.3) * 0.3 * s;
    const rp = piv(funnel, 'tw' + i, [0, y, 0]);
    M(rp, G.tor(0.42, 24, 6), i % 2 ? cloud : cloud2, [0, 0, 0], [r, r, r * 0.7], [HALF, 0, 0]);
    if (!B.lo && i % 2 === 0) M(rp, G.arc(0.05, PI * 0.7, 12), glow, [0, 0, 0], [r * 1.02, r * 1.02, r * 0.7], [HALF, 0, i]); // lightning-lit edge
    rings.push([rp, i, r]);
  }
  M(funnel, latheGeo('funnelCore', [[0.15, -FH], [0.3, -FH * 0.75], [0.6, -FH * 0.45], [1.0, -FH * 0.2], [1.25, 0]]), cloud2, [0, 0, 0], 1);
  const core2 = live(M(funnel, latheGeo('funnelCore2', [[0.2, -FH * 1.0], [0.4, -FH * 0.7], [0.75, -FH * 0.4], [1.15, -FH * 0.15], [1.4, 0]], 14), stormCore, [0, 0, 0], [1.05, 1, 1.05]));
  // debris orbiting the funnel
  const debris = [];
  for (let i = 0; i < 10; i++) { const d = live(M(funnel, i % 3 ? G.ico(0) : G.dod(), i % 2 ? rock : rock2, [0, 0, 0], 0.12 + hash(i) * 0.25)); debris.push([d, hash(i + 1), hash(i + 9) * TAU]); }
  // lightning bolts flickering inside the storm
  const bolts = [];
  for (let k = 0; k < 4; k++) {
    const g = piv(funnel, 'bolt' + k); let x = 0, y = -FH * 0.1, z = 0;
    for (let i = 0; i < 6; i++) { const nx = (hash(k * 31 + i) - 0.5) * 2.2, ny = y - FH * 0.14, nz = (hash(k * 17 + i * 3) - 0.5) * 2.2; seg(g, [x, y, z], [nx, ny, nz], 0.05, bolt, 0.7, 4); x = nx; y = ny; z = nz; }
    g.rotation.y = k * 1.6; g.visible = false; bolts.push(g);
  }
  up.push((dt, t) => {
    const k = st.phase;
    for (const [rp, i, r] of rings) { rp.rotation.y += dt * (2.5 + i * 0.6) * (0.8 + 0.3 * k); rp.position.x = Math.sin(t * 1.6 + i * 0.7) * r * 0.25; rp.position.z = Math.cos(t * 1.3 + i * 0.9) * r * 0.2; }
    funnel.rotation.y += dt * 1.2; core2.rotation.y -= dt * 2.1;
    for (const [d, h, a0] of debris) { const a = a0 + t * (1.4 + h); const y = -FH * (0.15 + h * 0.8); const R = 0.7 + (1 - h) * 0.22 * s; d.position.set(Math.cos(a) * R, y + Math.sin(t * 2 + a0) * 0.3, Math.sin(a) * R); d.rotation.x += dt * 3; d.rotation.z += dt * 2; }
    for (let i = 0; i < bolts.length; i++) bolts[i].visible = hash(Math.floor(t * (6 + 4 * k)) * 7 + i * 13) > (k > 2 ? 0.55 : 0.75);
    for (const [pp, i] of puffs) { pp.position.y = hc[1] + hr * (0.8 + hash(i) * 0.5) + Math.sin(t * 0.9 + i) * hr * 0.12; pp.rotation.y += dt * 0.3; }
    for (const [pp, i] of puffsM) { pp.rotation.y += dt * 0.4; pp.scale.setScalar(1 + Math.sin(t * 0.9 + i * 1.7) * 0.12); }
    for (const [bp, x] of boulders) { bp.position.y = 0.09 * s + Math.sin(t * 1.4 + x) * 0.012 * s; bp.rotation.y += dt * 0.4 * x; }
    for (let i = 0; i < orbShell.length; i++) { orbShell[i].rotation.y += dt * 4; orbShell[i].scale.setScalar(0.075 * s * (1 + Math.sin(t * 9 + i * 2) * 0.12)); }
  });
  return { bones: b, radius: 2.6, headBone: b.head, headTop: hc[1] + hr * 1.7 };
}

/* ================================================================== 7. crystal dragon */
function bCrystalDragon(B) {
  const { kit, root, up, C, st } = B;
  const K = 2.35;
  const rock = kit.mat(shade(C.primary, 0.12), { metal: 0.25, rough: 0.55, flat: true, kind: 'rock', rep: 3, rim: 1.3 }), rock2 = kit.mat(shade(C.secondary, 0.1), { metal: 0.2, rough: 0.7, flat: true, kind: 'rock', rep: 4 });
  const plateM = kit.mat('#8a9cc8', { metal: 0.45, rough: 0.35, flat: true, kind: 'rock', rep: 2, rim: 0.8 }); // pale crystal-quartz belly / brow plates
  // crystal cluster: a few faceted spires of different sizes leaning outward from p
  const cluster = (bone, p, n, size, lean = 0.4, seed = 0) => {
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU + seed, h = size * (0.55 + hash(seed * 13 + i) * 0.7) * (i ? 1 : 1.4), r = size * 0.16 * (i ? 0.8 : 1.1);
      M(bone, G.oct(), (i + seed) % 2 ? cryA : cryB, [p[0] + Math.cos(a) * size * 0.18 * (i ? 1 : 0), p[1] + h * 0.4, p[2] + Math.sin(a) * size * 0.18 * (i ? 1 : 0)], [r, h, r], [Math.sin(a) * lean * (i ? 1 : 0.3), 0, -Math.cos(a) * lean * (i ? 1 : 0.3)]);
    }
  };
  const cryA = kit.mat(C.accent, { glow: true, ei: 0.75, flat: true, opacity: 0.9, metal: 0.3, rough: 0.1 }), cryB = kit.mat('#d68bff', { glow: true, ei: 0.75, flat: true, opacity: 0.9, metal: 0.3, rough: 0.1 });
  const glow = kit.mat(C.glow, { glow: true, ei: 2.2 }), memA = kit.mat(C.accent, { glow: true, ei: 0.55, opacity: 0.42, double: true, metal: 0.4, rough: 0.05 });
  const memB = kit.mat('#d68bff', { glow: true, ei: 0.55, opacity: 0.42, double: true, metal: 0.4, rough: 0.05 }), prism = kit.mat('#ffffff', { glow: true, ei: 2.6, flat: true, key: 'prism' });
  const eyeG = B.lo ? glow : kit.mat('#e8b8ff', { glow: true, ei: 2.2, key: 'eye' }), IB = B.hi ? 2 : 1;
  const P = (a) => a.map((x) => x * K);
  const { b, v } = skeleton(root, {
    hips: P([0, 1.05, -0.55]), spine: P([0, 0.05, 0.5]), chest: P([0, 0.1, 0.45]), neck: P([0, 0.38, 0.45]), head: P([0, 0.92, 0.72]),
    shL: P([0.5, -0.15, 0.15]), elL: P([0, -0.5, 0.08]), handL: P([0, -0.48, -0.02]), shR: P([-0.5, -0.15, 0.15]), elR: P([0, -0.5, 0.08]), handR: P([0, -0.48, -0.02]),
    legL: P([0.5, -0.1, -0.1]), knL: P([0, -0.45, 0.15]), footL: P([0, -0.42, -0.12]), legR: P([-0.5, -0.1, -0.1]), knR: P([0, -0.45, 0.15]), footR: P([0, -0.42, -0.12]),
  });
  // body: faceted rock with crystal growths
  M(b.hips, G.ico(IB), rock, [0, 0.05 * K, -0.1 * K], P([0.55, 0.48, 0.75]));
  M(b.spine, G.ico(IB), rock, [0, 0.05 * K, 0], P([0.6, 0.52, 0.6]));
  M(b.chest, G.ico(IB), rock, [0, 0, 0.1 * K], P([0.62, 0.6, 0.55]));
  if (!B.lo) { // big crystal clusters break the silhouette (shoulders, hips, back)
    cluster(b.chest, [0.32 * K, 0.4 * K, 0.1 * K], B.hi ? 4 : 3, 0.42 * K, 0.5, 1); cluster(b.chest, [-0.32 * K, 0.4 * K, 0.1 * K], B.hi ? 4 : 3, 0.42 * K, 0.5, 2);
    cluster(b.hips, [0, 0.42 * K, -0.35 * K], B.hi ? 5 : 3, 0.5 * K, 0.45, 3);
    if (B.hi) { cluster(b.spine, [0.3 * K, 0.35 * K, 0], 3, 0.3 * K, 0.6, 4); cluster(b.spine, [-0.3 * K, 0.35 * K, 0], 3, 0.3 * K, 0.6, 5); }
  }
  for (let i = 0; i < 5; i++) M(b.spine, G.box(), rock2, [0, -0.38 * K, (-0.6 + i * 0.3) * K], P([0.5 - i * 0.02, 0.06, 0.2]), [0.1, 0, 0]);
  const growth = [[b.hips, -0.55, 0.42], [b.hips, -0.2, 0.5], [b.spine, -0.1, 0.55], [b.spine, 0.25, 0.55], [b.chest, -0.05, 0.62], [b.chest, 0.3, 0.55]];
  for (let i = 0; i < growth.length; i++) {
    const [p, z0, y0] = growth[i];
    M(p, G.oct(), i % 2 ? cryB : cryA, [0, y0 * K, z0 * K], P([0.09, 0.42, 0.09]), [-0.35, 0, 0]);
    for (const x of [-1, 1]) M(p, G.oct(), i % 2 ? cryA : cryB, [x * 0.14 * K, (y0 - 0.06) * K, (z0 + 0.03) * K], P([0.05, 0.24, 0.05]), [-0.3, 0, -x * 0.5]);
  }
  // flank crystal scales + dorsal ridge shards
  for (const [bone, z0, n] of [[b.hips, -0.45, 4], [b.spine, -0.25, 4], [b.chest, -0.05, 3]]) for (let i = 0; i < n; i++) for (const x of [-1, 1]) {
    const z = (z0 + i * 0.17) * K, y = (0.02 + (i % 2) * 0.12) * K;
    M(bone, G.oct(), (i + (x > 0 ? 1 : 0)) % 2 ? cryA : cryB, [x * 0.5 * K, y, z], P([0.035, 0.12, 0.07]), [0.4, 0, -x * 1.1]);
    M(bone, G.box(), rock2, [x * 0.46 * K, y - 0.12 * K, z], P([0.05, 0.16, 0.14]), [0, 0, -x * 0.35]);
  }
  for (let i = 0; i < 9; i++) M(b.spine, G.oct(), i % 2 ? cryB : cryA, [0, (0.5 + Math.sin(i * 0.7) * 0.05) * K, (-0.9 + i * 0.2) * K], P([0.03, 0.14 + (i % 3) * 0.05, 0.05]), [-0.3, 0, 0]);
  // chest prism core (hue-cycling)
  const core = live(M(b.chest, G.oct(), prism, [0, -0.02 * K, 0.64 * K], P([0.13, 0.2, 0.1])));
  const coreHalo = kit.halo(b.chest, [0, -0.02 * K, 0.7 * K], 0.75 * K, '#ffffff', { opacity: 0.4, pulse: 0.2 });
  M(b.chest, G.tor(0.12, 24), cryA, [0, -0.02 * K, 0.62 * K], 0.2 * K);
  // neck
  const nk = [[0, 0, 0], [0, 0.35, 0.25], [0, 0.68, 0.5], [0, 0.92, 0.72]].map(P);
  if (!B.lo) {
    M(b.neck, taperTube('cdNeck', [[0, -0.12 * K, -0.12 * K, 0.36 * K], [0, 0.17 * K, 0.1 * K, 0.31 * K], [0, 0.52 * K, 0.36 * K, 0.25 * K], [0, 0.8 * K, 0.6 * K, 0.2 * K], [0, 0.98 * K, 0.8 * K, 0.17 * K]], 12, 3, 0.9), rock);
    // pale throat keel: a second smooth tube riding the neck's underside (conformal, no protruding tabs)
    const NP = [[-0.12, -0.12, 0.36], [0.17, 0.1, 0.31], [0.52, 0.36, 0.25], [0.8, 0.6, 0.2], [0.98, 0.8, 0.17]];
    M(b.neck, taperTube('cdThroat', NP.map(([y, z, r]) => [0, (y - 0.64 * r * 0.52) * K, (z + 0.77 * r * 0.52) * K, r * 0.56 * K]), 10, 3), plateM);
  }
  for (let i = 0; i < 3; i++) {
    if (B.lo) { limbSeg(b.neck, nk[i], nk[i + 1], (0.3 - i * 0.04) * K, rock, 0.85, 0.08, 7); M(b.neck, G.ico(0), rock2, nk[i + 1], (0.26 - i * 0.035) * K); }
    spike(b.neck, [nk[i + 1][0], nk[i + 1][1] + 0.12 * K, nk[i + 1][2] - 0.14 * K], [0, nk[i + 1][1] + 0.4 * K, nk[i + 1][2] - 0.38 * K], 0.06 * K, i % 2 ? cryB : cryA, 4);
  }
  // head
  const H = piv(b.head, 'headS'); H.scale.setScalar(B.lo ? 1.15 : 1.3); // a heavier head reads at battle distance
  M(H, G.ico(IB), rock, [0, 0.05 * K, 0.18 * K], P([0.24, 0.17, 0.3]));
  if (!B.lo) for (const x of [-1, 1]) {
    M(H, G.rbox(), plateM, [x * 0.12 * K, 0.17 * K, 0.3 * K], P([0.11, 0.04, 0.26]), [0.12, x * 0.25, x * 0.35]); // brow ridge
    M(H, G.oct(), rock2, [x * 0.19 * K, -0.02 * K, 0.12 * K], P([0.06, 0.1, 0.12]), [0, 0, x * 0.5]); // cheek horn base
  }
  M(H, G.oct(), rock2, [0, 0, 0.55 * K], P([0.17, 0.11, 0.32]));
  M(H, G.oct(), glow, [0, -0.05 * K, 0.55 * K], P([0.12, 0.03, 0.28]));
  const jaw = piv(H, 'jaw', [0, -0.08 * K, 0.12 * K]);
  M(jaw, G.oct(), rock2, [0, -0.04 * K, 0.36 * K], P([0.15, 0.05, 0.38]));
  for (let i = 0; i < 4; i++) for (const x of [-1, 1]) spike(jaw, [x * 0.09 * K, 0.0, (0.2 + i * 0.12) * K], [x * 0.09 * K, 0.09 * K, (0.22 + i * 0.12) * K], 0.02 * K, cryA, 4);
  for (const x of [-1, 1]) {
    M(H, G.oct(), rock2, [x * 0.16 * K, 0.115 * K, 0.34 * K], P([0.075, 0.05, 0.08]));
    M(H, G.oct(), eyeG, [x * 0.16 * K, 0.12 * K, 0.37 * K], P([0.05, 0.026, 0.06]), [0, x * 0.4, 0]);
    kit.halo(H, [x * 0.17 * K, 0.12 * K, 0.42 * K], 0.3 * K, C.accent, { opacity: 0.4, ph: x });
    for (let i = 0; i < 4; i++) spike(H, [x * (0.1 + i * 0.03) * K, (0.15 + i * 0.02) * K, (0.1 - i * 0.07) * K], [x * (0.2 + i * 0.12) * K, (0.4 + i * 0.05) * K, (-0.35 - i * 0.12) * K], (0.045 - i * 0.006) * K, i % 2 ? cryB : cryA, 4);
  }
  spike(H, [0, 0.2 * K, 0.25 * K], [0, 0.55 * K, -0.1 * K], 0.05 * K, cryA, 4);
  for (let i = 0; i < 4; i++) for (const x of [-1, 1]) spike(H, [x * 0.1 * K, -0.08 * K, (0.4 + i * 0.1) * K], [x * 0.1 * K, -0.17 * K, (0.42 + i * 0.1) * K], 0.018 * K, cryA, 4);
  for (const x of [-1, 1]) for (let i = 0; i < 3; i++) M(H, G.oct(), cryB, [x * 0.2 * K, (0.02 - i * 0.05) * K, (0.05 - i * 0.08) * K], P([0.02, 0.09, 0.03]), [0, 0, -x * (1.2 + i * 0.2)]);
  // legs + claws
  for (const [sd, x] of SIDES) {
    M(b['sh' + sd], G.ico(1), rock2, [0, 0, 0], P([0.24, 0.22, 0.26]));
    M(b['sh' + sd], G.oct(), cryA, [x * 0.12 * K, 0.18 * K, -0.05 * K], P([0.06, 0.24, 0.06]), [0, 0, -x * 0.5]);
    limbSeg(v['arm' + sd], [0, 0, 0], P([0, -0.5, 0.08]), 0.16 * K, rock, 0.8, 0.08, 7);
    M(b['el' + sd], G.ico(0), rock2, [0, 0, 0], 0.13 * K);
    limbSeg(b['el' + sd], [0, 0, 0], P([0, -0.48, -0.02]), 0.12 * K, rock2, 0.85, 0.08, 7);
    M(b['hand' + sd], G.rbox(), rock, [0, -0.02 * K, 0.08 * K], P([0.28, 0.1, 0.34]));
    for (let i = -1; i <= 1; i++) spike(b['hand' + sd], [i * 0.09 * K, -0.03 * K, 0.22 * K], [i * 0.1 * K, -0.05 * K, 0.42 * K], 0.035 * K, cryA, 4);
    M(v['leg' + sd], G.ico(1), rock2, [0, 0, 0], P([0.28, 0.3, 0.32]));
    limbSeg(v['leg' + sd], [0, 0, 0], P([0, -0.45, 0.15]), 0.2 * K, rock, 0.75, 0.08, 7);
    M(b['kn' + sd], G.ico(0), rock2, [0, 0, 0], 0.13 * K);
    M(b['kn' + sd], G.oct(), cryB, [x * 0.1 * K, 0.05 * K, -0.08 * K], P([0.04, 0.2, 0.04]), [-0.6, 0, -x * 0.4]);
    limbSeg(b['kn' + sd], [0, 0, 0], P([0, -0.42, -0.12]), 0.13 * K, rock2, 0.8, 0.08, 7);
    M(b['foot' + sd], G.rbox(), rock, [0, -0.03 * K, 0.1 * K], P([0.3, 0.1, 0.36]));
    if (!B.lo) M(b['foot' + sd], G.ico(1), rock, [0, 0.03 * K, -0.02 * K], P([0.16, 0.12, 0.16])); // heel/ankle mass
    for (let i = -1; i <= 1; i++) spike(b['foot' + sd], [i * 0.09 * K, -0.04 * K, 0.24 * K], [i * 0.1 * K, -0.06 * K, 0.42 * K], 0.035 * K, cryA, 4);
    for (let i = 0; i < 3; i++) { M(v['arm' + sd], G.oct(), i % 2 ? cryA : cryB, [x * 0.13 * K, -(0.1 + i * 0.13) * K, -0.06 * K], P([0.025, 0.1, 0.025]), [0, 0, -x * 1.2]); M(v['leg' + sd], G.oct(), i % 2 ? cryB : cryA, [x * 0.17 * K, -(0.08 + i * 0.12) * K, -0.05 * K], P([0.03, 0.12, 0.03]), [0, 0, -x * 1.2]); }
  }
  // prism wings: crystal ribs + triangular membrane panels in two tints
  const wings = [];
  for (const [, x] of SIDES) {
    const w = piv(b.chest, 'wing', [x * 0.4 * K, 0.45 * K, -0.05 * K]);
    const WP = [[0, 0, 0], [1.3, 0.6, -0.2], [2.5, 0.2, -0.45], [2.2, -0.35, -0.85], [1.6, -0.55, -1.05], [0.9, -0.5, -1.0], [0.2, -0.25, -0.85]].map((q) => [q[0] * x * K, q[1] * K, q[2] * K]);
    limbSeg(w, WP[0], WP[1], 0.1 * K, rock, 0.6, 0.08, 6);
    if (!B.lo) { limbSeg(w, [WP[0][0] * 0.9 + WP[1][0] * 0.1, WP[0][1] + 0.05 * K, WP[0][2]], [WP[1][0], WP[1][1] + 0.04 * K, WP[1][2]], 0.05 * K, B.hi ? plateM : rock, 0.5, 0.05, 6); seg(w, WP[1], WP[2], 0.05 * K, cryA, 0.35, 5); } // pale leading edge + crystal finger
    if (!B.lo) for (let i = 1; i < 4; i++) { const f = i / 4; spike(w, [WP[1][0] * f, WP[1][1] * f + 0.05 * K, WP[1][2] * f], [WP[1][0] * f - x * 0.04 * K, WP[1][1] * f + 0.22 * K, WP[1][2] * f - 0.05 * K], 0.03 * K, i % 2 ? cryA : cryB, 4); }
    for (let i = 2; i < 6; i++) seg(w, WP[1], WP[i], 0.035 * K, cryA, 0.4, 4);
    for (let i = 1; i < 6; i++) M(w, membraneGeo('cdw' + x + i, [WP[0], WP[i], WP[i + 1]], [[0, 1, 2]]), i % 2 ? memA : memB);
    M(w, G.oct(), cryB, WP[1], P([0.07, 0.3, 0.07]), [0, 0, -x * 0.9]);
    for (let i = 2; i < 6; i++) M(w, G.oct(), i % 2 ? cryA : cryB, WP[i], P([0.04, 0.14, 0.04]), [0, 0, -x * (0.5 + i * 0.2)]);
    if (!B.lo) for (let i = 2; i < 6; i++) { // crystal shards along the trailing edge
      const a = WP[i], c = WP[i + 1];
      for (let k = 1; k <= (B.hi ? 2 : 1); k++) { const f = k / 3, q = [a[0] + (c[0] - a[0]) * f, a[1] + (c[1] - a[1]) * f, a[2] + (c[2] - a[2]) * f]; spike(w, q, [q[0] + x * 0.05 * K, q[1] - 0.22 * K, q[2] - 0.12 * K], 0.03 * K, (i + k) % 2 ? cryA : cryB, 4); }
    }
    wings.push([w, x]);
  }
  // tail with crystal fan
  const tail = []; let p = piv(b.hips, 'tail0', [0, 0.05 * K, -0.72 * K]); tail.push(p);
  for (let i = 0; i < 7; i++) {
    const r = (0.22 - i * 0.026) * K;
    limbSeg(p, [0, 0, 0], [0, -0.03 * K, -0.36 * K], r, i % 2 ? rock2 : rock, 0.85, 0.08, 7);
    spike(p, [0, r * 0.7, -0.15 * K], [0, r * 0.7 + 0.18 * K, -0.3 * K], 0.035 * K, i % 2 ? cryB : cryA, 4);
    const n = piv(p, 'tail' + (i + 1), [0, -0.03 * K, -0.36 * K]); tail.push(n); p = n;
  }
  for (let i = -1; i <= 1; i++) M(p, G.oct(), i ? cryB : cryA, [i * 0.12 * K, 0, -0.2 * K], P([0.05, 0.16, 0.34]), [0, i * 0.5, 0]);
  up.push((dt, t) => {
    const k = st.phase;
    for (const [w, x] of wings) { w.rotation.z = x * (0.15 + Math.sin(t * (1.6 + 0.8 * (k - 1))) * (0.22 + 0.08 * (k - 1))); w.rotation.y = x * 0.25; }
    for (let i = 0; i < tail.length; i++) { tail[i].rotation.y = Math.sin(t * 1.4 - i * 0.6) * 0.12; tail[i].rotation.x = 0.05; }
    jaw.rotation.x = 0.1 + Math.sin(t * 2) * 0.08;
    if (!st.tinted) prism.emissive.setHSL((t * 0.12) % 1, 0.9, 0.6);
    if (coreHalo) coreHalo.material.color.setHSL((t * 0.12) % 1, 0.8, 0.6);
    core.rotation.y += dt * 1.2;
  });
  return { bones: b, radius: 2.6, headBone: b.head, headTop: 0.6 * K };
}

/* ================================================================== 8. Kahkahan — dimensional jester */
function bJester(B) {
  const { kit, root, up, C, st } = B;
  const purple = kit.mat(C.primary, { metal: 0.25, rough: 0.55, kind: 'fabric', rep: 6 }), ivory = kit.mat(C.secondary, { metal: 0.1, rough: 0.5, kind: 'leather', rep: 4 });
  const gold = kit.mat(C.accent, { metal: 0.9, rough: 0.2, kind: 'metal', rep: 2 }), glow = kit.mat(C.glow, { glow: true, ei: 1.7 }), cyan = kit.mat('#29e0ff', { glow: true, ei: 1.7 });
  const capeV = kit.mat('#ffffff', { rough: 0.7, metal: 0.1, double: true, vc: true, kind: 'fabric', rep: 2, key: 'cape' });
  const skin = kit.mat(C.skin, { rough: 0.5 }), black = kit.mat('#0c0810', { metal: 0.6, rough: 0.2 }), card = kit.mat('#f6f2ea', { rough: 0.4, double: true });
  const swirl = kit.mat('#ff3cd2', { glow: true, ei: 1.3, opacity: 0.55, double: true }), swirl2 = kit.mat('#29e0ff', { glow: true, ei: 1.3, opacity: 0.55, double: true });
  const bodyR = humanBody(B, { H: 4.9, w: 1.0, l: 1.22, d: 1.05, arm: 1.15, leg: 1.05, mats: { armor: purple, under: purple, skin: ivory, trim: gold, glow }, armored: false, noHead: true });
  const { b, v, s, thigh, shin } = bodyR, hr = bodyR.hr * 1.22; // oversized mask head: the jester's face is the read
  // layered coat: flared purple frock over the hips with a gold hem, ivory lining showing at the split (medium/high)
  if (!B.lo) {
    M(b.hips, foldLathe('jesterCoat', [[0.17, 0.08], [0.19, -0.02], [0.24, -0.16], [0.31, -0.32], [0.35, -0.4], [0.33, -0.41]], 24, 7, 0.12), purple, [0, 0, 0], [s, s, s * 0.9]);
    ringXZ(b.hips, 0.345 * s, 0.05, gold, [0, -0.395 * s, 0], 28, 0.9);
    M(b.hips, foldLathe('jesterLining', [[0.16, 0.0], [0.22, -0.16], [0.29, -0.32], [0.32, -0.38]], 20, 5, 0.06), ivory, [0, 0, 0], [s * 0.96, s, s * 0.86]);
    for (let i = 0; i < 4; i++) M(b.chest, G.sph(0), gold, [0, (0.04 + i * 0.07) * s, 0.15 * s], 0.014 * s); // coat buttons
  }
  // harlequin split: ivory left leg + right sleeve over the purple base (classic two-tone silhouette)
  if (!B.lo) {
    limbSeg(v.legL, [0, 0.02 * s, 0], [0, -thigh, 0], 0.112 * s, ivory, 0.78, 0.13);
    limbSeg(b.knL, [0, 0.0, 0], [0, -shin + 0.05 * s, 0], 0.084 * s, ivory, 0.75, 0.14);
  }
  // dagged peplum: ring of pointed tabs around the hips, alternating colours, gold bells on the points
  for (let i = 0; i < (B.lo ? 8 : 14); i++) {
    const n = B.lo ? 8 : 14, a = i / n * TAU;
    if (B.lo) { const r = 0.19 * s; spike(b.hips, [Math.sin(a) * r, 0.04 * s, Math.cos(a) * r * 0.85], [Math.sin(a) * r * 1.35, -0.2 * s, Math.cos(a) * r * 1.15], 0.05 * s, i % 2 ? ivory : purple, 4); continue; }
    // dagged hem: pointed tabs hang from the coat's hem, a gold bell on every point
    const r = 0.335 * s, tip = [Math.sin(a) * r * 1.06, -0.53 * s, Math.cos(a) * r * 0.95];
    spike(b.hips, [Math.sin(a) * r, -0.39 * s, Math.cos(a) * r * 0.9], tip, 0.055 * s, i % 2 ? ivory : purple, 4);
    if (B.hi) M(b.hips, G.sph(0), gold, tip, 0.016 * s);
  }
  // harlequin diamonds
  for (let i = 0; i < 10; i++) {
    const row = Math.floor(i / 5), col = i % 5, x = (col - 2) * 0.065 * s, y = (0.08 + row * 0.13) * s;
    const zs = 0.1575 * s * Math.sqrt(Math.max(0, 1 - ((y + 0.02 * s - 0.15 * s) / (0.18 * s)) ** 2 - (x / (0.24 * s)) ** 2)) + 0.004 * s; // ride the chest surface
    M(b.chest, G.oct(), (col + row) % 2 ? ivory : glow, [x, y + 0.02 * s, zs], [0.035 * s, 0.06 * s, 0.01 * s], [0, (col - 2) * 0.35, 0]);
  }
  for (const [sd, x] of SIDES) {
    for (let i = 0; i < 3; i++) M(b['kn' + sd], G.oct(), i % 2 ? ivory : glow, [0, (-0.07 - i * 0.1) * s, (0.094 - i * 0.008) * s], [0.035 * s, 0.05 * s, 0.01 * s]);
    // curled shoes with bells
    spike(b['foot' + sd], [0, 0.04 * s, 0.18 * s], [0, 0.12 * s, 0.32 * s], 0.035 * s, purple, 6);
    M(b['foot' + sd], G.sph(0), gold, [0, 0.13 * s, 0.33 * s], 0.025 * s);
    // puffy sleeves & cuffs
    M(v['arm' + sd], G.sph(1), x > 0 ? ivory : purple, [0, -0.08 * s, 0], [0.105 * s, 0.13 * s, 0.105 * s]);
    for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; M(b['el' + sd], G.cone(4), k % 2 ? ivory : gold, [Math.cos(a) * 0.06 * s, -0.27 * s, Math.sin(a) * 0.06 * s], [0.018 * s, 0.06 * s, 0.018 * s], [0, 0, 0]); }
  }
  // ruff collar
  for (let r = 0; r < (B.hi ? 2 : 1); r++) for (let i = 0; i < 12; i++) { const a = (i + r * 0.5) / 12 * TAU, R = (0.15 + r * 0.035) * s; M(b.chest, G.sph(B.lo ? 0 : 1), (i + r) % 2 ? ivory : purple, [Math.cos(a) * R, (0.315 - r * 0.02) * s, Math.sin(a) * R * 0.85], [0.075 * s, 0.03 * s, 0.05 * s], [0, -a, 0.35]); }
  if (!B.lo) ringXZ(b.chest, 0.12 * s, 0.25, gold, [0, 0.335 * s, 0], 18);
  // two-faced mask
  const hc = [0, 0.1 * s, 0];
  M(b.head, G.halfSph(), ivory, [0, hc[1], hr * 0.08], [hr * 0.92, hr * 1.01, hr * 0.95], [0, -HALF, 0]);
  M(b.head, G.halfSph(), black, [0, hc[1], hr * 0.08], [hr * 0.92, hr * 1.01, hr * 0.95], [0, HALF, 0]);
  M(b.head, G.arc(0.12, PI * 0.8, 10), glow, [0, hc[1] - hr * 0.3, hr * 0.92], hr * 0.4, [0, 0, PI * 1.1]);
  M(b.head, G.oct(), glow, [hr * 0.35, hc[1] + hr * 0.2, hr * 0.92], [hr * 0.14, hr * 0.2, hr * 0.05]);
  M(b.head, G.oct(), cyan, [-hr * 0.35, hc[1] + hr * 0.2, hr * 0.92], [hr * 0.14, hr * 0.2, hr * 0.05]);
  kit.halo(b.head, [hr * 0.35, hc[1] + hr * 0.2, hr * 1.0], hr * 0.7, C.glow, { opacity: 0.4 }); kit.halo(b.head, [-hr * 0.35, hc[1] + hr * 0.2, hr * 1.0], hr * 0.7, '#29e0ff', { opacity: 0.4, ph: 2 });
  if (!B.lo) for (const [, x] of SIDES) M(b.head, G.tor(0.18, 16), gold, [x * hr * 0.35, hc[1] + hr * 0.2, hr * 0.9], [hr * 0.2, hr * 0.26, hr * 0.12]); // eye rims
  // two-tone split coat-tail cape
  for (const [, x] of (B.lo ? [['L', 0]] : SIDES)) cape(B, b.chest, { pos: [x * 0.075 * s, 0.05 * s, -0.12 * s], w: 0.17 * s, wTop: 0.13 * s, len: 0.62 * s, mat: capeV, color: x > 0 ? C.primary : '#1a1024', trim: C.accent, tatter: true, seed: x > 0 ? 3 : 7, base: 0.12, amp: 0.08, flare: 0.6, freq: 2.2, wrap: 0.03 * s });
  M(b.head, G.box(), gold, [-hr * 0.35, hc[1] - hr * 0.25, hr * 0.92], [hr * 0.06, hr * 0.25, hr * 0.03]);
  // jester hat: three floppy points with bells (chained pivots)
  M(b.head, G.tor(0.25, 20), gold, [0, hc[1] + hr * 0.6, 0], [hr * 0.95, hr * 0.95, hr * 0.9], [HALF, 0, 0]);
  const points = [];
  for (let i = 0; i < 3; i++) {
    const a = (i - 1) * 1.0, chain = [];
    let p = piv(b.head, 'hatPoint' + i, [Math.sin(a) * hr * 0.4, hc[1] + hr * 0.8, -Math.abs(a) * hr * 0.1]);
    p.rotation.z = -a * 0.9;
    for (let j = 0; j < 4; j++) {
      const r = hr * (0.42 - j * 0.09), len = hr * 0.7;
      seg(p, [0, 0, 0], [0, len, 0], r, (i + j) % 2 ? purple : ivory, (r - hr * 0.09) / r, 8);
      chain.push(p);
      p = piv(p, 'hp' + i + j, [0, len, 0]);
    }
    M(p, G.sph(1), gold, [0, 0.05 * s, 0], hr * 0.18);
    points.push([chain, i]);
  }
  // scepter (marotte) in the right hand
  const wp = piv(b.weaponR, 'marotte'); wp.rotation.x = -0.3;
  seg(wp, [0, 0, -0.15 * s], [0, 0, 0.55 * s], 0.012 * s, gold, 1, 6);
  M(wp, G.sph(1), ivory, [0, 0, 0.62 * s], 0.05 * s); M(wp, G.cone(5), glow, [0, 0.05 * s, 0.62 * s], [0.04 * s, 0.08 * s, 0.04 * s]);
  M(wp, G.tor(0.2, 12), glow, [0, 0, 0.55 * s], 0.035 * s);
  // portal rings near the hands
  const portals = [];
  for (const [, x] of SIDES) {
    const pr = piv(root, 'portal', [x * 1.4, 2.6, 0.4]);
    M(pr, G.tor(0.08, 36), x > 0 ? glow : cyan, [0, 0, 0], 0.55);
    for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; M(pr, G.box(), gold, [Math.cos(a) * 0.55, Math.sin(a) * 0.55, 0], [0.06, 0.06, 0.08], [0, 0, a]); }
    const inner = live(M(pr, G.disc(24), x > 0 ? swirl : swirl2, [0, 0, 0], 0.5));
    kit.halo(pr, [0, 0, 0.05], 1.6, x > 0 ? C.glow : '#29e0ff', { opacity: 0.28, pulse: 0.25, ph: x });
    const inner2 = live(M(pr, G.arc(0.1, PI * 1.3, 16), x > 0 ? cyan : glow, [0, 0, 0.02], 0.3));
    portals.push([pr, inner, inner2, x]);
  }
  // floating cards and dice
  const cards = piv(root, 'cards', [0, 2.3, 0]), cardList = [];
  const NC = B.lo ? 6 : 8;
  for (let i = 0; i < NC; i++) {
    const c = piv(cards, 'card' + i);
    const m = live(M(c, G.box(), card, [0, 0, 0], [0.26, 0.38, 0.012]));
    M(m, G.box(), i % 2 ? glow : cyan, [0, 0, 0], [1.08, 1.06, 0.6]);
    M(m, G.oct(), i % 2 ? glow : black, [0, 0, 0.6], [0.25, 0.22, 0.5]);
    cardList.push([c, m, i / NC * TAU]);
  }
  const dice = [];
  for (let i = 0; i < 3; i++) { const d = piv(root, 'die' + i); M(d, G.box(), ivory, [0, 0, 0], 0.22); for (let f = 0; f < 3; f++) M(d, G.sph(0), f === i ? glow : black, [f === 0 ? 0.112 : 0, f === 1 ? 0.112 : 0, f === 2 ? 0.112 : 0], 0.03); dice.push(d); }
  up.push((dt, t) => {
    const k = st.phase;
    for (const [chain, i] of points) for (let j = 0; j < chain.length; j++) { chain[j].rotation.x = -0.25 + Math.sin(t * 2.2 + i + j * 0.8) * 0.18 - j * 0.12; if (j) chain[j].rotation.z = (i - 1) * -0.35 + Math.sin(t * 1.7 + j + i * 2) * 0.12; }
    for (const [pr, inner, inner2, x] of portals) { inner.rotation.z += dt * 3 * x * k; inner2.rotation.z -= dt * 5 * x; pr.position.y = 2.6 + Math.sin(t * 1.3 + x) * 0.25; pr.rotation.y = x * 0.6 + Math.sin(t * 0.7) * 0.2; }
    cards.rotation.y += dt * 0.9 * k;
    for (const [c, m, a] of cardList) { const R = 1.5 + 0.2 * (k - 1); c.position.set(Math.cos(a) * R, Math.sin(t * 1.5 + a * 2) * 0.5, Math.sin(a) * R); m.rotation.y += dt * 2.5; m.rotation.x = Math.sin(t + a) * 0.3; }
    for (let i = 0; i < 3; i++) { const a = -t * 0.8 + i * TAU / 3, d = dice[i]; d.position.set(Math.cos(a) * 0.9, 5.4 + Math.sin(t * 2 + i) * 0.2, Math.sin(a) * 0.9); d.rotation.x += dt * (1 + i); d.rotation.y += dt * 1.7; }
  });
  return { bones: b, radius: 1.4, headBone: b.head, headTop: hc[1] + hr * 3.4 };
}

/* ================================================================== 9. Kırıkkanat — fallen sky-warrior */
function bFallen(B) {
  const { kit, root, up, C, st } = B;
  const armor = kit.mat(C.primary, { metal: 0.8, rough: 0.3, kind: 'armor', rep: 3 }), under = kit.mat(C.secondary, { metal: 0.3, rough: 0.7, kind: 'fabric', rep: 6 });
  const gold = kit.mat(C.accent, { metal: 0.95, rough: 0.2, kind: 'metal', rep: 2 }), glow = kit.mat(C.glow, { glow: true, ei: 1.6 }), corrupt = kit.mat('#7a3cff', { glow: true, ei: 1.9 });
  const skin = kit.mat(C.skin, { rough: 0.65, kind: 'skin', rep: 3 }), feather = kit.mat('#ece6d4', { metal: 0.1, rough: 0.6, double: true }), burnt = kit.mat('#2a2230', { metal: 0.2, rough: 0.9, double: true });
  const capeV = kit.mat('#ffffff', { rough: 0.85, metal: 0.04, double: true, vc: true, kind: 'fabric', rep: 2, key: 'cape' }), steel = kit.mat('#dcdce6', { metal: 0.95, rough: 0.15, kind: 'metal', rep: 2 }), chainM = kit.mat('#8a8070', { metal: 0.9, rough: 0.4 });
  const feather2 = kit.mat('#c9c0aa', { metal: 0.1, rough: 0.65, double: true });
  const bodyR = humanBody(B, { H: 5.6, w: 1.12, l: 1.2, d: 1.05, mats: { armor, under, skin, trim: gold, glow }, armored: true, pauldron: 1.35, gauntlet: true, noHead: true });
  const { b, s, hr } = bodyR;
  // corrupted heart-gem: a cracked violet stone set in a gold sunburst between the pec plates
  const gem = piv(b.chest, 'heartGem', [0, 0.17 * s, 0.178 * s]);
  M(gem, G.oct(), corrupt, [0, 0, 0], [0.032 * s, 0.05 * s, 0.018 * s]);
  M(gem, G.tor(0.18, 18), gold, [0, 0, -0.004 * s], 0.042 * s);
  if (!B.lo) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; spike(gem, [Math.cos(a) * 0.045 * s, Math.sin(a) * 0.045 * s, -0.006 * s], [Math.cos(a) * (i % 2 ? 0.07 : 0.09) * s, Math.sin(a) * (i % 2 ? 0.07 : 0.09) * s, -0.012 * s], 0.008 * s, gold, 4); }
  kit.halo(gem, [0, 0, 0.01 * s], 0.16 * s, '#7a3cff', { opacity: 0.35, pulse: 0.3 });
  // corruption cracks across the bright armor
  for (const [a, c] of [[[0.03, 0.08, 0.16], [0.15, 0.24, 0.12]], [[-0.06, 0.12, 0.155], [-0.13, 0.28, 0.12]], [[0.02, 0.02, 0.11], [-0.06, 0.12, 0.11]]]) seg(a[2] > 0.12 ? b.chest : b.spine, a.map((q) => q * s), c.map((q) => q * s), 0.006 * s, corrupt, 0.5, 4);
  // winged helm
  const hc = [0, 0.1 * s, 0];
  M(b.head, G.sph(1), armor, [0, hc[1] + hr * 0.05, 0], [hr * 1.0, hr * 1.05, hr * 1.02]);
  M(b.head, G.box(), under, [0, hc[1] - hr * 0.1, hr * 0.78], [hr * 1.3, hr * 0.85, hr * 0.4]);
  M(b.head, G.box(), glow, [0, hc[1] + hr * 0.12, hr * 0.98], [hr * 1.1, hr * 0.08, 0.02 * s]);
  for (const [, x] of SIDES) kit.halo(b.head, [x * hr * 0.32, hc[1] + hr * 0.12, hr * 1.05], hr * 0.9, C.glow, { opacity: 0.38, ph: x });
  M(b.head, G.box(), gold, [0, hc[1] + hr * 0.6, hr * 0.5], [hr * 0.12, hr * 0.5, hr * 0.9], [0.3, 0, 0]);
  const fGeo = shapeGeo('feather', [[0, -0.04], [0.3, -0.09], [0.85, -0.07], [1, 0], [0.85, 0.04], [0.3, 0.06], [0, 0.03]], 0.02, 0.005);
  for (const [, x] of SIDES) for (let i = 0; i < 3; i++) M(b.head, fGeo, i ? gold : armor, [x * hr * 0.95, hc[1] + hr * (0.3 + i * 0.12), -hr * 0.1], hr * (1.2 - i * 0.25), [0, x > 0 ? 0.6 : PI - 0.6, 0.6 + i * 0.25], 'YXZ');
  // broken halo (arc pieces + one drifting fragment)
  const halo = piv(b.head, 'brokenHalo', [0, hc[1] + hr * 2.0, -hr * 0.4]); halo.rotation.x = HALF - 0.35;
  M(halo, G.arc(0.07, PI * 0.8, 14), glow, [0, 0, 0], hr * 1.5, [0, 0, 0.3]);
  M(halo, G.arc(0.07, PI * 0.55, 10), glow, [0, 0, 0], hr * 1.5, [0, 0, PI * 1.05]);
  const frag = piv(halo, 'haloFrag');
  M(frag, G.arc(0.07, PI * 0.25, 6), corrupt, [0, 0, 0], hr * 1.5, [0, 0, PI * 0.72]);
  if (!B.lo) for (let i = 0; i < 3; i++) { const a = 0.3 + i * 1.1; kit.halo(halo, [Math.cos(a) * hr * 1.5, Math.sin(a) * hr * 1.5, 0], hr * 1.2, C.glow, { opacity: 0.25, ph: i }); }
  // wings: left intact, right broken
  const wings = [];
  const mkWing = (x, broken) => {
    const root0 = piv(b.chest, 'wingRoot', [x * 0.1 * s, 0.3 * s, -0.18 * s]); root0.rotation.set(0.2, x * 0.45, x * 0.35); root0.scale.setScalar(B.lo ? 1 : 1.18);
    const segs = broken ? [[0.5, 0.45], [0.35, 0.15]] : [[0.55, 0.5], [0.6, 0.25], [0.55, -0.05]];
    let p = root0; const bonesW = [];
    for (let i = 0; i < segs.length; i++) {
      const [L, rise] = segs[i];
      seg(p, [0, 0, 0], [x * L * s, rise * s, 0], (0.04 - i * 0.008) * s, broken ? burnt : armor, 0.8, 6);
      const nF = broken ? (i ? 2 : 3) : 4;
      for (let f = 0; f < nF; f++) {
        const k = (f + 0.5) / nF, len = (broken ? 0.45 + hash(i * 5 + f) * 0.25 : 0.6 + i * 0.25 + f * 0.05) * s;
        M(p, fGeo, broken && f % 2 ? burnt : feather, [x * L * s * k, rise * s * k, -0.01 * s * f], len, [0, 0, -HALF + x * (0.25 + i * 0.18)]);
        if (B.hi) M(p, fGeo, broken ? burnt : feather2, [x * L * s * (k - 0.5 / nF), rise * s * k + 0.02 * s, 0.012 * s], len * 0.62, [0, 0, -HALF + x * (0.4 + i * 0.18)]); // covert row
      }
      bonesW.push(p);
      p = piv(p, 'wingJ' + i, [x * L * s, rise * s, 0]);
    }
    if (broken) { for (let k = 0; k < 4; k++) live(M(p, G.cone(5), corrupt, [x * 0.03 * s * k, 0.04 * s, 0], [0.03 * s, 0.12 * s, 0.03 * s])); }
    else spike(p, [0, 0, 0], [x * 0.12 * s, 0.1 * s, 0], 0.025 * s, gold, 4);
    wings.push([root0, bonesW, x, broken, p]);
  };
  mkWing(1, false); mkWing(-1, true);
  // tattered cape
  cape(B, b.chest, { pos: [0, 0.31 * s, -0.175 * s], w: 0.62 * s, wTop: 0.36 * s, len: 1.0 * s, mat: capeV, color: '#e4dcc8', trim: C.accent, tatter: true, seed: 9, base: 0.1, amp: 0.06 });
  if (!B.lo) flames(B, wings[wings.length - 1][4], [0, 0.02 * s, 0], { n: 3, h: 0.2 * s, r: 0.04 * s, color: '#7a3cff', core: '#d8b8ff', ei: 1.6, seed: 1 });
  // broken greatsword (weaponR)
  const wp = piv(b.weaponR, 'brokenSword'); wp.rotation.x = -0.35;
  M(wp, shapeGeo('brokenBlade', [[0, -0.075], [0.7, -0.07], [0.78, -0.02], [0.84, -0.06], [0.95, 0.01], [0.86, 0.04], [0.9, 0.075], [0.6, 0.07], [0, 0.075]], 0.025, 0.006), steel, [0, 0, 0.18 * s], s * 1.05, [0, -HALF, 0]);
  M(wp, shapeGeo('bladeCrack', [[0, -0.01], [0.3, 0.012], [0.55, -0.012], [0.82, 0.01], [0.82, 0.02], [0.55, 0], [0.3, 0.024], [0, 0.01]], 0.03), corrupt, [0, 0, 0.18 * s], s * 1.05, [0, -HALF, 0]);
  M(wp, shapeGeo('wingGuard', [[-0.25, 0], [-0.18, 0.06], [0, 0.03], [0.18, 0.06], [0.25, 0], [0, -0.02]], 0.04, 0.008), gold, [0, 0, 0.17 * s], s, [0, 0, 0]);
  seg(wp, [0, 0, -0.18 * s], [0, 0, 0.16 * s], 0.02 * s, under, 1, 6);
  M(wp, G.oct(), glow, [0, 0, -0.2 * s], 0.035 * s);
  // broken shackles + hanging chains on both wrists
  const chains = [];
  for (const [sd] of SIDES) {
    ringXZ(b['el' + sd], 0.07 * s, 0.25, chainM, [0, -0.25 * s, 0], 14);
    let p = piv(b['el' + sd], 'chain', [0, -0.27 * s, 0.05 * s]); const ch = [];
    for (let i = 0; i < 4; i++) { M(p, G.tor(0.28, 10, 4), chainM, [0, -0.025 * s, 0], [0.018 * s, 0.03 * s, 0.018 * s], [0, i % 2 ? HALF : 0, 0]); ch.push(p); p = piv(p, 'link' + i, [0, -0.05 * s, 0]); }
    chains.push(ch);
  }
  up.push((dt, t) => {
    const k = st.phase;
    for (const [r0, bw, x, broken, tipP] of wings) {
      const f = Math.sin(t * (broken ? 2.6 : 1.4)) * (broken ? 0.06 : 0.14) * (k > 1 ? 1.6 : 1);
      r0.rotation.z = x * (0.35 + f); r0.rotation.y = x * (0.45 + (k > 1 ? 0.15 : 0));
      for (let i = 1; i < bw.length; i++) bw[i].rotation.z = x * Math.sin(t * 1.4 - i) * 0.08;
      if (broken) for (let i = 0; i < tipP.children.length; i++) { const c = tipP.children[i]; c.scale.y = 0.12 * s * (0.6 + hash(Math.floor(t * 12) + i) * 0.9); }
    }
    frag.rotation.z = Math.sin(t * 0.8) * 0.15; frag.position.z = Math.sin(t * 1.2) * hr * 0.2;
    halo.rotation.y = Math.sin(t * 0.5) * 0.1;
    for (let c = 0; c < chains.length; c++) for (let i = 0; i < chains[c].length; i++) chains[c][i].rotation.x = Math.sin(t * 2.2 + i * 0.6 + c) * 0.18;
  });
  return { bones: b, radius: 1.7, headBone: b.head, headTop: hc[1] + hr * 2.4 };
}

/* ================================================================== 10. Kadim Hükümdar — final overlord */
function bOverlord(B) {
  const { kit, root, up, C, st } = B;
  const robe = kit.mat(C.primary, { metal: 0.3, rough: 0.6, double: true, kind: 'fabric', rep: 6 }), armor = kit.mat(C.secondary, { metal: 0.85, rough: 0.3, kind: 'armor', rep: 3 });
  const gold = kit.mat(C.accent, { metal: 0.95, rough: 0.2, kind: 'metal', rep: 2 }), glow = kit.mat(C.glow, { glow: true, ei: 1.7 }), cosmic = kit.mat('#7a5cff', { glow: true, ei: 1.5 });
  const skin = kit.mat(C.skin, { metal: 0.4, rough: 0.5, kind: 'carbon', rep: 3 }), black = kit.mat('#020104', { metal: 1, rough: 0.05, rim: 1.6 }), star = kit.mat('#ffffff', { glow: true, ei: 2.2 });
  const capeV = kit.mat('#ffffff', { rough: 0.8, metal: 0.05, double: true, vc: true, kind: 'fabric', rep: 2, key: 'cape' }), spirit = kit.mat(C.glow, { glow: true, ei: 1.0, opacity: 0.45, key: 'spirit' });
  const column = kit.mat(C.glow, { glow: true, ei: 1.4, opacity: 0.3, double: true, key: 'column' });
  const bodyR = humanBody(B, { H: 10.4, w: 1.2, l: 1.15, d: 1.05, arm: 1.12, mats: { armor, under: armor, skin, trim: gold, glow }, armored: true, pauldron: 1.45, gauntlet: true, noLegs: true, noHead: true, claw: gold });
  const { b, s, hr, hipY } = bodyR;
  // robe (lathe bell) from the waist to just above the ground, gold trims, rune band
  const RH = (hipY - 0.12) / s; // robe length in design units
  const robePts = B.lo ? [[0.2, 0.06], [0.22, -0.1], [0.27, -RH * 0.4], [0.36, -RH * 0.8], [0.44, -RH]] : [[0.2, 0.06], [0.215, -0.1], [0.24, -RH * 0.3], [0.29, -RH * 0.62], [0.38, -RH * 0.9], [0.45, -RH], [0.41, -RH * 1.01]];
  if (B.lo) M(b.hips, latheGeo('overlordRobeL', robePts, 20), robe, [0, 0, 0], s);
  else {
    // folded outer robe (deep vertical folds toward the hem) + a darker split under-robe that shows between the drapes
    M(b.hips, foldLathe('overlordRobe', robePts, 32, 11, 0.09), robe, [0, 0, 0], s);
    M(b.hips, foldLathe('overlordUnder', [[0.2, -0.05], [0.25, -RH * 0.4], [0.33, -RH * 0.85], [0.4, -RH * 1.0], [0.36, -RH * 1.012]], 24, 7, 0.06), armor, [0, 0, 0], [s * 1.04, s, s * 1.04]);
  }
  for (const [r, y] of B.lo ? [[0.435, -RH * 0.985], [0.3, -RH * 0.68], [0.22, -0.08]] : [[0.22, -0.08]]) ringXZ(b.hips, r * s, 0.04, gold, [0, y * s, 0], 32);
  if (!B.lo) { // jewelled belt: gold plates + glowing gems ride the waist (reads as an ornate girdle)
    for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; M(b.hips, G.rbox(), gold, [Math.sin(a) * 0.222 * s, -0.02 * s, Math.cos(a) * 0.222 * s], [0.06 * s, 0.07 * s, 0.014 * s], [0, a, 0]); if (i % 2 === 0) M(b.hips, G.oct(), glow, [Math.sin(a) * 0.232 * s, -0.02 * s, Math.cos(a) * 0.232 * s], [0.012 * s, 0.02 * s, 0.008 * s], [0, a, 0]); }
  }
  // front tabard + two side drapes (moving cloth breaks the bell silhouette into folds)
  // front tabard + two side drapes, tilted along the robe's flare so they lie ON the robe (they used to sink inside it)
  // these front drapes barely swing (amp/base tiny), so their conservative cape box is tightened to the real sway range
  const snug = (m) => { const bb = m.geometry.boundingBox, L = -bb.min.y / 1.05; bb.min.y = -L * 1.02; bb.min.z = -0.15 * L; bb.max.z = 0.15 * L; return m; };
  if (!B.lo) { const tp = piv(b.hips, 'tabard', [0, -0.04 * s, 0.232 * s]); tp.rotation.x = -0.24; snug(cape(B, tp, { pos: [0, 0, 0], w: 0.3 * s, wTop: 0.2 * s, len: RH * 0.96 * s, mat: capeV, color: '#2c1f3d', trim: C.accent, dots: B.hi ? '#7a5cff' : null, seed: 6, base: 0.02, amp: 0.02, flare: 0.1, freq: 0.8, side: -1, wrap: 0.02 * s })); }
  if (!B.lo) for (const [, x] of SIDES) { const dp = piv(b.hips, 'drape', [x * 0.228 * s, -0.02 * s, 0.02 * s]); dp.rotation.order = 'YXZ'; dp.rotation.set(-0.26, x * HALF, 0); snug(cape(B, dp, { pos: [0, 0, 0], w: 0.26 * s, wTop: 0.16 * s, len: RH * 0.94 * s, mat: capeV, color: '#120c1c', trim: '#5a3c9a', tatter: true, seed: 11 + x, base: 0.02, amp: 0.025, flare: 0.1, freq: 0.7, side: -1, wrap: 0.03 * s })); }
  if (B.lo) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; M(b.hips, G.box(), i % 3 ? cosmic : glow, [Math.cos(a) * 0.3 * s, -RH * 0.68 * s, Math.sin(a) * 0.3 * s], [0.03 * s, 0.05 * s, 0.006 * s], [0, -a + HALF, 0]); }
  else { const tp = b.hips.getObjectByName('tabard'); for (let i = 0; i < 8; i++) M(tp, G.oct(), i % 3 ? cosmic : glow, [0, -RH * s * (0.16 + i * 0.1), 0.028 * s], [0.016 * s, 0.028 * s, 0.006 * s]); } // rune column down the tabard
  if (B.lo) M(b.hips, G.box(), gold, [0, -RH * 0.45 * s, 0.28 * s], [0.06 * s, RH * 0.8 * s, 0.01 * s], [0.13, 0, 0]);
  M(b.hips, latheGeo('overlordColumn', [[0.05, -RH * 1.01], [0.33, -RH * 0.9], [0.18, -RH * 0.4], [0.06, -0.05]], 16), column, [0, 0, 0], s);
  // chest sigil
  const sig = piv(b.chest, 'sigil', [0, 0.18 * s, 0.16 * s]);
  M(sig, G.tor(0.1, 28), glow, [0, 0, 0], 0.06 * s);
  for (let i = 0; i < 3; i++) { const a = i / 3 * TAU + HALF; seg(sig, [Math.cos(a) * 0.055 * s, Math.sin(a) * 0.055 * s, 0], [Math.cos(a + TAU / 3) * 0.055 * s, Math.sin(a + TAU / 3) * 0.055 * s, 0], 0.005 * s, gold, 1, 4); }
  M(sig, G.oct(), black, [0, 0, 0.005 * s], 0.02 * s);
  // high collar of spires
  for (let i = 0; i < 9; i++) { const a = (i - 4) * 0.28, h = (0.22 - Math.abs(i - 4) * 0.025) * s; spike(b.chest, [Math.sin(a) * 0.14 * s, 0.3 * s, -Math.cos(a) * 0.08 * s], [Math.sin(a) * 0.22 * s, 0.3 * s + h, -Math.cos(a) * 0.14 * s], 0.018 * s, i % 2 ? armor : gold, 4); }
  // masked head: elongated skull mask, five eyes, crown of spires, jaw plate
  const hc = [0, 0.1 * s, 0];
  M(b.head, G.sph(1), black, [0, hc[1] + hr * 0.1, 0], [hr * 0.85, hr * 1.15, hr * 0.95]);
  M(b.head, G.box(), armor, [0, hc[1] - hr * 0.55, hr * 0.5], [hr * 0.9, hr * 0.35, hr * 0.5]);
  const eyes = [[-0.38, 0.15], [0.38, 0.15], [-0.25, 0.4], [0.25, 0.4], [0, 0.62]];
  const eyeMeshes = eyes.map(([x, y], i) => live(M(b.head, G.sph(1), i === 4 ? cosmic : glow, [x * hr, hc[1] + y * hr, hr * 0.86], [hr * 0.13, hr * 0.07, hr * 0.06])));
  eyes.forEach(([x, y], i) => kit.halo(b.head, [x * hr, hc[1] + y * hr, hr * 0.95], hr * (i === 4 ? 0.8 : 0.55), i === 4 ? '#7a5cff' : C.glow, { opacity: 0.38, ph: i }));
  ringXZ(b.head, hr * 0.92, 0.12, gold, [0, hc[1] + hr * 0.75, 0], 24);
  for (let i = 0; i < 7; i++) { const a = i / 7 * TAU, h = (i === 0 ? 1.5 : 0.7 + (i % 2) * 0.35) * hr; spike(b.head, [Math.sin(a) * hr * 0.88, hc[1] + hr * 0.8, Math.cos(a) * hr * 0.88], [Math.sin(a) * hr * 1.05, hc[1] + hr * 0.8 + h, Math.cos(a) * hr * 1.05], hr * 0.11, i % 2 ? armor : gold, 4); }
  M(b.head, G.oct(), glow, [0, hc[1] + hr * 1.0, hr * 0.95], [hr * 0.12, hr * 0.2, hr * 0.08]);
  // halo of seven seals (rotating)
  const seals = piv(b.head, 'seals', [0, hc[1] + hr * 0.4, -hr * 1.6]);
  M(seals, G.tor(0.015, 64), gold, [0, 0, 0], 0.3 * s);
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * TAU, sp = piv(seals, "seal" + i, [Math.cos(a) * 0.3 * s, Math.sin(a) * 0.3 * s, 0]);
    M(sp, G.cyl(1, 14), black, [0, 0, 0], [0.065 * s, 0.012 * s, 0.065 * s], [HALF, 0, 0]);
    M(sp, G.tor(0.12, 20), i % 2 ? cosmic : glow, [0, 0, 0.007 * s], 0.06 * s);
    M(sp, G.oct(), gold, [0, 0, 0.01 * s], [0.018 * s, 0.03 * s, 0.006 * s]);
  }
  // long cosmic cape with star specks
  cape(B, b.chest, { pos: [0, 0.31 * s, -0.175 * s], w: 0.86 * s, wTop: 0.5 * s, len: 1.42 * s, mat: capeV, color: '#170d26', trim: C.accent, dots: '#b8a8ff', seed: 3, base: 0.06, amp: 0.035, flare: 0.15, freq: 0.9 });
  if (!B.lo) for (const [sd, x] of SIDES) flames(B, b['sh' + sd], [x * 0.03 * s, 0.1 * s, -0.02 * s], { n: B.hi ? 4 : 3, h: 0.22 * s, r: 0.045 * s, color: '#6a4cff', core: C.glow, ei: 1.5, seed: x });
  if (B.hi) tendrils(B, b.hips, [0, 1, 2, 3].map((i) => { const a = (i + 0.5) / 4 * PI + PI * 0.5; return { p: [Math.cos(a) * 0.36 * s, -RH * 0.8 * s, Math.sin(a) * 0.34 * s], rx: 0, ry: -a, rz: 1.25 }; }), { mat: kit.mat('#0c0716', { metal: 0.2, rough: 0.7, emissive: '#2a1060', ei: 0.5 }), glow: cosmic, len: 0.32 * s, r: 0.03 * s, segs: 4, amp: 0.18, speed: 1.2 });
  // scepter with a dead star (vertical staff in the right hand)
  const wp = piv(b.weaponR, 'scepter');
  seg(wp, [0, -0.6 * s, 0.03 * s], [0, 0.95 * s, 0.03 * s], 0.014 * s, armor, 1, 8);
  for (const y of [-0.55, -0.1, 0.5]) ringXZ(wp, 0.02 * s, 0.3, gold, [0, y * s, 0.03 * s], 12);
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU; spike(wp, [0, 0.9 * s, 0.03 * s], [Math.cos(a) * 0.07 * s, 1.05 * s, 0.03 * s + Math.sin(a) * 0.07 * s], 0.01 * s, gold, 4); }
  const starP = piv(wp, 'deadStar', [0, 1.1 * s, 0.03 * s]);
  M(starP, G.sph(2), black, [0, 0, 0], 0.07 * s);
  const sr1 = live(M(starP, G.tor(0.04, 40), glow, [0, 0, 0], 0.1 * s)), sr2 = live(M(starP, G.tor(0.03, 40), cosmic, [0, 0, 0], 0.12 * s, [1.1, 0, 0]));
  kit.halo(starP, [0, 0, 0], 0.4 * s, C.glow, { opacity: 0.35, pulse: 0.25 });
  const motes = []; for (let i = 0; i < 5; i++) motes.push([live(M(starP, G.ico(0), star, [0, 0, 0], 0.01 * s)), i / 5 * TAU]);
  // two floating spectral hands behind the shoulders
  const ghostHands = [];
  for (const [, x] of SIDES) {
    const gh = piv(b.chest, 'ghostHand', [x * 0.42 * s, 0.12 * s, -0.12 * s]); gh.rotation.set(-0.4, 0, x * 0.5);
    hand(gh, s * 2.0, spirit, x, { claw: glow });
    ghostHands.push([gh, x]);
  }
  up.push((dt, t) => {
    const k = st.phase;
    seals.rotation.z += dt * 0.25 * k;
    sr1.rotation.x += dt * 1.5; sr1.rotation.y += dt * 0.7; sr2.rotation.z += dt * 2;
    for (const [m, a0] of motes) { const a = a0 + t * 2.4; m.position.set(Math.cos(a) * 0.15 * s, Math.sin(a * 1.3) * 0.05 * s, Math.sin(a) * 0.15 * s); }
    for (const [gh, x] of ghostHands) { gh.position.y = 0.12 * s + Math.sin(t * 1.1 + x) * 0.03 * s; gh.rotation.z = x * (0.5 + Math.sin(t * 0.8 + x) * 0.12); gh.position.x = x * (0.42 + 0.05 * (k - 1)) * s; }
    eyeMeshes[4].visible = k > 1 || Math.sin(t * 0.6) > -0.2;
    for (let i = 0; i < 4; i++) eyeMeshes[i].scale.y = hr * 0.07 * (Math.sin(t * 0.7 + i * 1.3) > 0.985 ? 0.15 : 1);
  });
  return { bones: b, radius: 2.6, headBone: b.head, headTop: hc[1] + hr * 2.4 };
}

const BUILDERS = {
  b2_serpent: bSerpent, b2_walker: bWalker, b2_dark_leader: bDarkLeader, b2_void_titan: bVoidTitan, b2_empress: bEmpress,
  b2_storm: bStorm, b2_crystal_dragon: bCrystalDragon, b2_jester: bJester, b2_fallen: bFallen, b2_overlord: bOverlord,
};

/* ================================================================== bake: merge static meshes per pivot + material */
const mergeFn = BGU.mergeGeometries || BGU.mergeBufferGeometries;
function normGeo(src, matrix) {
  const g = src.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k);
  g.morphAttributes = {};
  if (!g.attributes.normal) g.computeVertexNormals();
  if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
  if (!g.index) { const n = g.attributes.position.count, idx = new Uint32Array(n); for (let i = 0; i < n; i++) idx[i] = i; g.setIndex(new THREE.BufferAttribute(idx, 1)); }
  g.clearGroups();
  g.applyMatrix4(matrix);
  return g;
}
function bake(root, owned) {
  if (typeof mergeFn !== 'function') return;
  const nodes = []; root.traverse((o) => { if (!o.isMesh) nodes.push(o); });
  for (const node of nodes) {
    const groups = new Map();
    for (const c of node.children) {
      if (!c.isMesh || c.userData.live || c.children.length || !c.visible) continue;
      let l = groups.get(c.material); if (!l) groups.set(c.material, (l = [])); l.push(c);
    }
    for (const [mat, list] of groups) {
      if (list.length < 2) continue;
      try {
        const geos = list.map((m) => { m.updateMatrix(); return normGeo(m.geometry, m.matrix); });
        const merged = mergeFn(geos, false);
        for (const g of geos) g.dispose();
        if (!merged) continue;
        merged.computeBoundingSphere(); merged.computeBoundingBox();
        const mesh = new THREE.Mesh(merged, mat); mesh.name = 'baked';
        node.add(mesh); owned.push(merged);
        for (const m of list) node.remove(m);
      } catch (e) { /* keep unmerged meshes */ }
    }
  }
}

/* ================================================================== build */
function ensureRig(rig) {
  for (const n of BONE_NAMES) if (!rig.bones[n]) { const o = new THREE.Object3D(); o.name = n; rig.root.add(o); rig.bones[n] = o; }
  return rig;
}

/** Build the 3D rig for a b2_* boss id (world units; def.scale is 1, nothing to scale). Unknown ids → b2_kara_sancak.
 *  opts.quality: 'low' | 'medium' | 'high' | 'ultra' (default globalThis.__NL_QUALITY || 'high'). */
export function buildEnemy2(id, opts = {}) {
  const def = ENEMIES2[id] || ENEMIES2.b2_kara_sancak;
  const prevQ = Q; Q = resolveQ(opts && opts.quality);
  try { return buildRig(def); } finally { Q = prevQ; }
}
function buildRig(def) {
  const st = { phase: 1, tinted: false, speed: 0 };
  const kit = makeKit(st, { rim: def.color || def.model.colors.glow, TX });
  const root = new THREE.Group();
  root.name = 'enemy:' + def.id; root.userData.enemyId = def.id;
  const updaters = [], owned = [];
  const B = { kit, root, up: updaters, C: def.model.colors, st, def, owned, q: Q, hi: isHi(), lo: isLo() };
  motionTracker(B);
  let info = null;
  try { info = BUILDERS[def.model.custom](B); } catch (e) {
    if (typeof console !== 'undefined') console.warn('[enemies2] build failed', def.id, e);
    while (root.children.length) root.remove(root.children[0]);
    updaters.length = 1; info = null;
  }
  if (!info) { // last-resort: plain armored humanoid so battles never break
    const m = kit.mat(def.color || '#888888', { metal: 0.5, rough: 0.4 });
    const r = humanBody(B, { H: 4.5, mats: { armor: m, under: m, skin: m, trim: m, glow: kit.mat(def.color || '#ffffff', { glow: true }) }, armored: true });
    info = { bones: r.b, radius: 1.4, headBone: r.b.head, headTop: 0.3 };
  }
  if (kit.halos.length) updaters.push((dt, t) => kit.updateHalos(t));
  bake(root, owned);
  // contact shadows: opaque parts cast (render preset decides via __NL_SHADOWS, like humanoid.js)
  const shadows = !!globalThis.__NL_SHADOWS;
  root.traverse((o) => { if (o.isMesh) { o.castShadow = shadows && !o.material.transparent; o.receiveShadow = false; } });
  const rig = { root, bones: info.bones, updaters, materials: kit.materials, glowMats: kit.glowMats, quality: Q };
  ensureRig(rig);
  // settle animated parts once (orbiters start at their t=0 spots), then measure the rest pose
  for (const u of updaters) { try { u(0, 0); } catch (e) { /* ignore */ } }
  root.updateMatrixWorld(true);
  const box = new THREE.Box3();
  root.traverse((o) => { if (o.isMesh) box.expandByObject(o, false); });
  const hp = new THREE.Vector3(); (info.headBone || rig.bones.head).getWorldPosition(hp);
  const fin = (x, d) => (Number.isFinite(x) && x > 0 ? x : d);
  rig.height = fin(box.max.y, def.model.height || 5);
  rig.headY = Math.min(rig.height, fin(hp.y + (info.headTop || 0), rig.height * 0.9));
  rig.headCenterY = fin(hp.y, rig.height * 0.85);
  rig.radius = Math.min(fin(def.radius || info.radius, 1.5), 2.8);
  rig.setTint = (hex) => kit.tint(hex);
  rig.setPhase = (n) => { const p = Math.max(1, Math.min(3, Math.round(Number(n) || 1))); st.phase = p; kit.setPhase(p); };
  rig.dispose = () => { kit.dispose(); for (const g of owned) g.dispose(); if (root.parent) root.parent.remove(root); };
  rig.enemyId = def.id; rig.kind = 'boss'; rig.animStyle = def.anim;
  rig.bossMeta = { id: def.id, element: def.element, faction: def.faction, title: def.bossTitle };
  return rig;
}
