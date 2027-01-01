// NOVA LEJYON — enemies: minions, elites and bosses (all original designs, Turkish names).
// export const ENEMIES = { [id]: EnemyDef }, export function buildEnemy(id) → Rig
//
// Humanoid enemies use buildFromSpec() from humanoid.js when it works; otherwise a small built-in
// humanoid builder (same bone layout) is used. Non-humanoids (insects, drone, dragon, crystal giant,
// void star, insect queen) are built here from primitives and expose the same bone names mapped to
// sensible pivots (dragon: head=head, front legs=arms, hind legs=legs; drone: rotor arms=arms ...).
// buildEnemy() ALREADY applies def.scale to rig.root (rig.height/radius/headY are final world sizes).
//
// v2 (enemies-v2): ENEMY_FACTIONS (6 villain factions), 16 m2_* minions + 8 e2_* elites (V2_DEFS), b2_* bosses merged from
// enemies2.js, plus ALL_ENEMIES / ENEMY_IDS / enemyList / enemyDef / enemiesOfFaction / ENEMY_TIERS / enemyTier / enemiesForLevel.
// v2 ids are non-enumerable on ENEMIES (Object.keys(ENEMIES) = the v1 set); look them up with ENEMIES[id] or enumerate ALL_ENEMIES.
import * as THREE from 'three';
import * as HUM from './humanoid.js';
import * as B2 from './enemies2.js'; // bosses-v2: ENEMIES2 + buildEnemy2 (b2_* bosses); used guarded
import * as TX from './textures.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'; // shared procedural detail maps (null in Node → materials stay plain)

/* ------------------------------------------------------------------ helpers: skills & hits */
const tele = (shape, size, time, at = 'self', arc) => {
  const t = { shape, time, at };
  if (shape === 'circle') t.radius = size;
  else if (shape === 'cone') { t.radius = size; t.arc = arc || 60; }
  else { t.length = size; t.width = arc || 2; }
  return t;
};
// Skill-like object for enemies. phase: 1 always, 2 unlocked under 60% hp, 3 under 30% hp.
function sk(id, name, desc, cd, type, power, anim, fx, color, sfx, params, telegraph = null, phase = 1) {
  const s = { id, name, desc, cd, type, power, anim, fx, color, sfx, params, phase };
  if (telegraph) s.telegraph = telegraph;
  return s;
}
const BOSS_PHASES = (t2, t3) => [{ at: 0.6, phase: 2, text: t2 }, { at: 0.3, phase: 3, text: t3 }];

/* ------------------------------------------------------------------ enemy definitions */
export const ENEMIES = {
  // ================= MINIONS =================
  m_robot: {
    id: 'm_robot', name: 'Demir Er', kind: 'minion', desc: 'Karanlık Konsey fabrikalarında üretilen standart robot asker.',
    base: { hp: 380, atk: 45, def: 34, spd: 3.8 }, scale: 1, anim: 'brawler', ai: 'melee', color: '#9aa4b5',
    model: { body: 'robot', height: 1.8, colors: { primary: '#5b6475', secondary: '#2b3039', accent: '#c9d1dd', skin: '#3a4150', glow: '#ff3344' },
      parts: [{ type: 'helmet_visor', color: 'secondary' }, { type: 'chest_plate', color: 'accent' }, { type: 'shoulder_pads', color: 'secondary' },
        { type: 'batons', side: 'R', color: 'glow', glow: true }, { type: 'eyes_glow' }, { type: 'boots_armored', color: 'secondary' }] },
    attack: { dmg: 1.0, range: 1.8, arc: 70, anim: 'thrust', knock: 1, fx: 'tech', sfx: 'punch' },
  },
  m_golge: {
    id: 'm_golge', name: 'Gölge Sürüngen', kind: 'minion', desc: 'Işığın değmediği yarıklardan sızan pençeli gölge yaratığı.',
    base: { hp: 300, atk: 50, def: 22, spd: 4.6 }, scale: 1, anim: 'acrobat', ai: 'melee', color: '#7d3cff',
    model: { body: 'beast', height: 1.7, colors: { primary: '#1a1426', secondary: '#2d2342', accent: '#5a3d8a', skin: '#221a33', glow: '#a86bff' },
      parts: [{ type: 'hood', color: 'primary' }, { type: 'eyes_glow' }, { type: 'tail', color: 'secondary' }, { type: 'shoulder_spikes', color: 'accent' },
        { type: 'daggers', side: 'both', color: 'glow', glow: true }, { type: 'aura', color: 'glow' }] },
    attack: { dmg: 0.9, range: 1.7, arc: 90, anim: 'slash', knock: 0.5, fx: 'shadow', sfx: 'slash' },
  },
  m_bocek: {
    id: 'm_bocek', name: 'Kabuk Böcek', kind: 'minion', desc: 'Kovan gezegeninden gelen dört bacaklı, zırhlı uzaylı böcek.',
    base: { hp: 320, atk: 44, def: 30, spd: 4.8 }, scale: 1.25, anim: 'heavy', ai: 'melee', color: '#6fd34a',
    model: { body: 'beast', height: 1.1, custom: 'insect', colors: { primary: '#2f4a1f', secondary: '#5f7d2a', accent: '#b8d64a', skin: '#1d2b14', glow: '#9dff3a' }, parts: [] },
    attack: { dmg: 1.0, range: 1.7, arc: 80, anim: 'smash', knock: 0.8, fx: 'nature', sfx: 'hit' },
  },
  m_zaman: {
    id: 'm_zaman', name: 'Kum Muhafızı', kind: 'minion', desc: 'Zaman tapınağını koruyan, kumdan dövülmüş mızraklı muhafız.',
    base: { hp: 360, atk: 48, def: 32, spd: 3.9 }, scale: 1, anim: 'swords', ai: 'melee', color: '#e0b04a',
    model: { body: 'athletic', height: 1.85, colors: { primary: '#8a6a35', secondary: '#3c2f1e', accent: '#e8c46a', skin: '#6b5638', glow: '#4ae0d0' },
      parts: [{ type: 'helmet_full', color: 'accent' }, { type: 'clock_halo', color: 'glow', glow: true }, { type: 'spear', side: 'R', color: 'accent' },
        { type: 'cape', color: 'secondary' }, { type: 'bracers', color: 'accent' }, { type: 'eyes_glow' }] },
    attack: { dmg: 1.05, range: 2.3, arc: 45, anim: 'thrust', knock: 1, fx: 'time', sfx: 'slash' },
  },
  m_lav: {
    id: 'm_lav', name: 'Kor Cüce', kind: 'minion', desc: 'Volkan derinliklerinde yaşayan, baltasını magmada döven tıknaz cüce.',
    base: { hp: 420, atk: 52, def: 38, spd: 3.4 }, scale: 0.85, anim: 'heavy', ai: 'melee', color: '#ff6a1a',
    model: { body: 'heavy', height: 1.6, colors: { primary: '#2c2220', secondary: '#4b3a30', accent: '#ff7a1a', skin: '#3b2b25', glow: '#ff8a1a', hair: '#ff5a00' },
      parts: [{ type: 'lava_cracks' }, { type: 'beard', color: 'hair', glow: true }, { type: 'horns', color: 'secondary' }, { type: 'axe', side: 'R', color: 'accent' },
        { type: 'belt', color: 'secondary' }, { type: 'eyes_glow' }] },
    attack: { dmg: 1.2, range: 1.7, arc: 90, anim: 'smash', knock: 2, fx: 'fire', sfx: 'hit_heavy' },
  },
  m_kristal: {
    id: 'm_kristal', name: 'Kristalcik', kind: 'minion', desc: 'Kristal ormanında canlanan küçük ama sert kristal golem.',
    base: { hp: 460, atk: 42, def: 46, spd: 3.2 }, scale: 0.9, anim: 'heavy', ai: 'melee', color: '#b36bff',
    model: { body: 'brute', height: 1.6, colors: { primary: '#4a3d52', secondary: '#6b5a78', accent: '#c58bff', skin: '#5a4a66', glow: '#d9a6ff' },
      parts: [{ type: 'crystal_head', color: 'accent', glow: true }, { type: 'spine_crystals', color: 'accent' }, { type: 'crystal_shards', color: 'glow' },
        { type: 'gauntlets', color: 'secondary' }] },
    attack: { dmg: 1.1, range: 1.8, arc: 90, anim: 'smash', knock: 1.5, fx: 'crystal', sfx: 'crystal' },
  },
  m_nisanci: {
    id: 'm_nisanci', name: 'Siber Keskin', kind: 'minion', desc: 'Uzaktan lazer tüfeğiyle hedef kilitleyen siber keskin nişancı.',
    base: { hp: 260, atk: 50, def: 20, spd: 3.3 }, scale: 1, anim: 'gunner', ai: 'ranged', keepDist: 9, color: '#33e0ff',
    model: { body: 'slim', height: 1.85, colors: { primary: '#14181f', secondary: '#2a313c', accent: '#33e0ff', skin: '#3a3f48', glow: '#ff3355' },
      parts: [{ type: 'hood', color: 'primary' }, { type: 'goggles', color: 'glow', glow: true }, { type: 'rifle', side: 'R', color: 'secondary' },
        { type: 'backpack', color: 'secondary' }, { type: 'glow_lines', color: 'accent' }] },
    attack: { dmg: 1.0, range: 12, arc: 0, anim: 'shoot', proj: { speed: 22, color: '#ff3355', size: 0.12, kind: 'bullet' }, knock: 0.3, fx: 'tech', sfx: 'laser' },
  },
  m_drone: {
    id: 'm_drone', name: 'Kamikaze Drone', kind: 'minion', desc: 'Hedefe kilitlenip üstüne dalan ve patlayan uçan drone.',
    base: { hp: 160, atk: 40, def: 15, spd: 7 }, scale: 1, anim: 'flyer', ai: 'charger', fly: true, color: '#ff4a2a',
    // charger: dashes at the target and explodes on contact (or when killed): dmg = atk*mult in radius, then dies.
    explode: { radius: 2.6, mult: 2.4, fuse: 0.6, fx: 'fire', sfx: 'explosion', onDeath: true },
    model: { body: 'robot', height: 1.7, custom: 'drone', colors: { primary: '#30343c', secondary: '#16181d', accent: '#ffb02a', skin: '#30343c', glow: '#ff3a1a' }, parts: [] },
    attack: { dmg: 0.6, range: 1.5, arc: 120, anim: 'punch', knock: 1, fx: 'tech', sfx: 'hit' },
  },

  // ================= ELITES =================
  e_komutan: {
    id: 'e_komutan', name: 'Demir Komutan', kind: 'elite', desc: 'Robot birliklerini yöneten, ağır kılıçlı saha komutanı.',
    base: { hp: 1500, atk: 80, def: 55, spd: 3.9 }, scale: 1, anim: 'swords', ai: 'melee', color: '#ff5a3a',
    model: { body: 'robot', height: 2.25, colors: { primary: '#3d4452', secondary: '#1e2229', accent: '#d64b2a', skin: '#3d4452', glow: '#ff5a3a' },
      parts: [{ type: 'helmet_full', color: 'secondary' }, { type: 'shoulder_spikes', color: 'accent' }, { type: 'chest_plate', color: 'accent' },
        { type: 'cape', color: 'accent' }, { type: 'greatsword', side: 'R', color: 'secondary' }, { type: 'eyes_glow' }, { type: 'boots_armored', color: 'secondary' }] },
    attack: { dmg: 1.25, range: 2.4, arc: 100, anim: 'slash', knock: 2, fx: 'physical', sfx: 'slash' },
    skills: [
      sk('ek_yarma', 'Kılıç Yarması', 'Önündeki geniş alana ağır bir kılıç savurur.', 7, 'cone', 2.4, 'spin', 'physical', '#ff5a3a', 'slash',
        { range: 5, arc: 100, hits: 1 }, tele('cone', 5, 0.9, 'self', 100)),
      sk('ek_emir', 'Saldırı Emri', 'Yakındaki tüm müttefiklerin saldırı gücünü artırır.', 18, 'buff', 0, 'roar', 'tech', '#ff9a3a', 'roar',
        { stat: 'atk', value: 0.25, duration: 8, team: true }),
    ],
  },
  e_dev_robot: {
    id: 'e_dev_robot', name: 'Kuşatma Robotu', kind: 'elite', desc: 'Omuz roketleri ve kol topuyla donatılmış dev kuşatma makinesi.',
    base: { hp: 1800, atk: 72, def: 65, spd: 3.0 }, scale: 1.15, anim: 'heavy', ai: 'melee', color: '#ffb02a',
    model: { body: 'robot', height: 2.6, colors: { primary: '#4a4f3a', secondary: '#24271d', accent: '#ffb02a', skin: '#4a4f3a', glow: '#ffcc33' },
      parts: [{ type: 'helmet_visor', color: 'secondary' }, { type: 'shoulder_rockets', color: 'accent' }, { type: 'arm_cannon', side: 'R', color: 'secondary' },
        { type: 'chest_plate', color: 'secondary' }, { type: 'boots_armored', color: 'secondary' }, { type: 'gauntlets', side: 'L', color: 'accent' }, { type: 'eyes_glow' }] },
    attack: { dmg: 1.3, range: 2.2, arc: 90, anim: 'smash', knock: 3, fx: 'tech', sfx: 'metal' },
    skills: [
      sk('ed_salvo', 'Roket Salvosu', 'Hedefin bulunduğu alana roket yağdırır.', 9, 'barrage', 2.6, 'shoot', 'fire', '#ffb02a', 'explosion',
        { count: 6, radius: 5, interval: 0.15 }, tele('circle', 5, 1.2, 'target')),
    ],
  },
  e_golge_sovalye: {
    id: 'e_golge_sovalye', name: 'Gölge Şövalye', kind: 'elite', desc: 'Ruhunu karanlığa satmış, hiçlik kılıcı taşıyan şövalye.',
    base: { hp: 1400, atk: 85, def: 50, spd: 4.4 }, scale: 1, anim: 'swords', ai: 'melee', color: '#8a4bff',
    model: { body: 'athletic', height: 2.3, colors: { primary: '#15121e', secondary: '#2e2742', accent: '#6a42b8', skin: '#2a2238', glow: '#b07bff' },
      parts: [{ type: 'helmet_full', color: 'primary' }, { type: 'horns', color: 'accent' }, { type: 'shoulder_spikes', color: 'secondary' },
        { type: 'cape', color: 'primary' }, { type: 'void_sword', side: 'R', color: 'glow', glow: true },
        { type: 'eyes_glow' }, { type: 'aura', color: 'glow' }] }, // v3: spec greaves (2.4k tris on high) → DRESS shin guards (≤ 40k budget)
    attack: { dmg: 1.2, range: 2.3, arc: 90, anim: 'slash', knock: 1.5, fx: 'shadow', sfx: 'slash' },
    skills: [
      sk('eg_hucum', 'Gölge Hücumu', 'Gölgeye dönüşüp önündeki her şeyi biçerek ileri atılır.', 7, 'dash', 2.5, 'dash', 'shadow', '#b07bff', 'dash',
        { dist: 9, width: 2.2 }, tele('line', 9, 0.9, 'self', 2.2)),
    ],
  },
  e_buyucu: {
    id: 'e_buyucu', name: 'Kara Büyücü', kind: 'elite', desc: 'Lanet çemberleri çizen ve gölge yaratıkları çağıran büyücü.',
    base: { hp: 1300, atk: 78, def: 42, spd: 3.4 }, scale: 1, anim: 'mage', ai: 'ranged', keepDist: 8, color: '#c04bff',
    model: { body: 'slim', height: 2.1, colors: { primary: '#2a1436', secondary: '#4a2460', accent: '#d9a63a', skin: '#5a4a5a', glow: '#d06bff' },
      parts: [{ type: 'robe', color: 'primary' }, { type: 'hood', color: 'secondary' }, { type: 'staff', side: 'R', color: 'accent' },
        { type: 'runes_orbit', color: 'glow', glow: true }, { type: 'orbit_orbs', color: 'glow', glow: true }, { type: 'eyes_glow' }] },
    attack: { dmg: 1.1, range: 10, arc: 0, anim: 'cast', proj: { speed: 14, color: '#d06bff', size: 0.25, kind: 'orb' }, knock: 0.5, fx: 'shadow', sfx: 'magic' },
    skills: [
      sk('eb_lanet', 'Lanet Çemberi', 'Hedefin altında yavaşlatan ve yakan bir lanet çemberi açar.', 8, 'zone', 2.4, 'cast', 'shadow', '#d06bff', 'magic',
        { radius: 4.5, duration: 5, ticks: 10, slow: 0.4 }, tele('circle', 4.5, 1.0, 'target')),
      sk('eb_cagri', 'Gölge Çağrısı', 'Yanına iki gölge sürüngen çağırır.', 16, 'summon', 1, 'summon', 'shadow', '#d06bff', 'void',
        { count: 2, duration: 15, unit: { hp: 0.2, atk: 0.5, kind: 'clone', enemyId: 'm_golge' } }),
    ],
  },

  // ================= BOSSES =================
  b_mekanik_ejder: {
    id: 'b_mekanik_ejder', name: 'Demirkanat', bossTitle: 'Mekanik Ejder', kind: 'boss',
    desc: 'Konsey mühendislerinin eski bir ejder iskeletine çelik ve reaktör gömerek yarattığı uçan savaş makinesi.',
    intro: 'Çelik kanatlarımın gölgesinde yanacaksınız!',
    base: { hp: 11000, atk: 130, def: 70, spd: 3.6 }, scale: 2.0, anim: 'heavy', ai: 'boss', color: '#ff7a1a',
    model: { body: 'beast', height: 2.7, custom: 'dragon', colors: { primary: '#3a4150', secondary: '#8a5a2b', accent: '#c9a24a', skin: '#1b1e25', glow: '#ff7a1a' }, parts: [] },
    attack: { dmg: 1.3, range: 4.5, arc: 110, anim: 'slash', knock: 3, fx: 'physical', sfx: 'metal' },
    phases: BOSS_PHASES('Reaktör aşırı ısınıyor!', 'Son güç: göklerden dalış!'),
    skills: [
      sk('bej_alev', 'Alev Nefesi', 'Reaktör alevini önündeki geniş bir koniye püskürtür.', 8, 'cone', 3.2, 'roar', 'fire', '#ff7a1a', 'fire',
        { range: 9, arc: 50, hits: 4 }, tele('cone', 9, 1.1, 'self', 50)),
      sk('bej_kanat', 'Kanat Fırtınası', 'Çelik kanatlarını çırparak çevresini savurur.', 10, 'aoe', 2.4, 'spin', 'tech', '#ffc06a', 'whoosh',
        { radius: 6, hits: 2, interval: 0.3 }, tele('circle', 6, 1.0, 'self')),
      sk('bej_hucum', 'Çelik Hücum', 'Başını eğip hedefe doğru ezici bir hücuma kalkar.', 9, 'dash', 3, 'charge', 'physical', '#c9a24a', 'dash',
        { dist: 11, width: 3 }, tele('line', 11, 1.0, 'self', 3)),
      sk('bej_fuze', 'Füze Yağmuru', 'Sırtındaki rampalardan hedef alanına füze yağdırır.', 13, 'barrage', 3.5, 'shoot', 'fire', '#ff5a1a', 'explosion',
        { count: 10, radius: 7, interval: 0.12 }, tele('circle', 7, 1.4, 'target'), 2),
      sk('bej_dalis', 'Göktaşı Dalışı', 'Havaya yükselip hedefin üstüne alev topu gibi çakılır.', 15, 'leap', 4.5, 'leap', 'fire', '#ff3a00', 'explosion',
        { dist: 14, radius: 6 }, tele('circle', 6, 1.3, 'target'), 3),
    ],
  },
  b_golge_lordu: {
    id: 'b_golge_lordu', name: 'Karanmor', bossTitle: 'Gölge Lordu', kind: 'boss',
    desc: 'Karanlık Konsey\'in gölge diyarındaki hükümdarı; tırpanıyla ışığı biçer.',
    intro: 'Işığınız bu diyarda sönecek.',
    base: { hp: 10000, atk: 140, def: 62, spd: 4.2 }, scale: 1.5, anim: 'swords', ai: 'boss', color: '#9b5bff',
    model: { body: 'giant', height: 3.0, colors: { primary: '#14101f', secondary: '#2b2340', accent: '#7d3cff', skin: '#3a2f4a', glow: '#b46bff' },
      parts: [{ type: 'hood', color: 'primary' }, { type: 'horns', color: 'accent', size: 1.4 }, { type: 'crown', color: 'glow', glow: true },
        { type: 'shoulder_spikes', color: 'secondary', size: 1.3 }, { type: 'cape', color: 'primary' }, { type: 'robe', color: 'secondary' },
        { type: 'scythe', side: 'R', color: 'glow', glow: true }, { type: 'eyes_glow' }, { type: 'aura', color: 'glow' }] },
    attack: { dmg: 1.35, range: 3.6, arc: 120, anim: 'slash', knock: 2.5, fx: 'shadow', sfx: 'slash' },
    phases: BOSS_PHASES('Gölgeler çoğalıyor!', 'Sonsuz gece çöküyor!'),
    skills: [
      sk('bgl_tirpan', 'Gölge Tırpanı', 'Tırpanını geniş bir yay çizerek savurur.', 6, 'cone', 2.6, 'spin', 'shadow', '#b46bff', 'slash',
        { range: 6, arc: 120, hits: 1 }, tele('cone', 6, 1.0, 'self', 120)),
      sk('bgl_girdap', 'Karanlık Girdap', 'Hedefin altında her şeyi içine çeken bir gölge girdabı açar.', 12, 'vortex', 3, 'cast', 'void', '#7d3cff', 'void',
        { radius: 6, duration: 3, pull: 4 }, tele('circle', 6, 1.2, 'target')),
      sk('bgl_adim', 'Gölge Adımı', 'Gölgelerin içinden hedefin yanına ışınlanıp patlama yaratır.', 9, 'teleport', 2.8, 'dash', 'shadow', '#b46bff', 'void',
        { dist: 8, then: { type: 'aoe', radius: 4.5 } }, tele('circle', 4.5, 0.9, 'target')),
      sk('bgl_ikiz', 'Gölge İkizleri', 'Kendi gölgesinden iki sürüngen yaratık doğurur.', 20, 'summon', 1.5, 'summon', 'shadow', '#7d3cff', 'void',
        { count: 2, duration: 15, unit: { hp: 0.05, atk: 0.5, kind: 'clone', enemyId: 'm_golge' } }, null, 2),
      sk('bgl_gece', 'Sonsuz Gece', 'Arenayı karartır ve rastgele noktalara gölge mızrakları indirir.', 16, 'storm', 4, 'roar', 'shadow', '#9b5bff', 'void',
        { radius: 9, strikes: 10, interval: 0.25 }, tele('circle', 9, 1.5, 'self'), 3),
    ],
  },
  b_kristal_dev: {
    id: 'b_kristal_dev', name: 'Ametist Dev', bossTitle: 'Kristal Dev', kind: 'boss',
    desc: 'Kristal ormanının kalbinde binlerce yıldır uyuyan, dağ boyutunda canlı kristal.',
    intro: 'Ormanımı kim rahatsız ediyor?',
    base: { hp: 14000, atk: 120, def: 85, spd: 3.0 }, scale: 2.4, anim: 'heavy', ai: 'boss', color: '#c58bff',
    model: { body: 'giant', height: 2.7, custom: 'crystal_giant', colors: { primary: '#4a3d52', secondary: '#2e2633', accent: '#b36bff', skin: '#4a3d52', glow: '#f0c8ff' }, parts: [] },
    attack: { dmg: 1.4, range: 4.2, arc: 100, anim: 'smash', knock: 3.5, fx: 'crystal', sfx: 'crystal' },
    phases: BOSS_PHASES('Kristal kabuğu sertleşiyor!', 'Prizma kalbi parlıyor!'),
    skills: [
      sk('bkd_yumruk', 'Kristal Yumruğu', 'İki yumruğunu yere indirip çevresini sarsar.', 7, 'aoe', 3, 'slam', 'crystal', '#c58bff', 'crystal',
        { radius: 5, hits: 1 }, tele('circle', 5, 1.0, 'self')),
      sk('bkd_sutun', 'Kristal Sütunlar', 'Hedef alanında yerden sivri kristal sütunlar fışkırtır.', 11, 'storm', 3.2, 'slam', 'crystal', '#b36bff', 'crystal',
        { radius: 8, strikes: 8, interval: 0.2 }, tele('circle', 8, 1.3, 'target')),
      sk('bkd_sacma', 'Elmas Saçma', 'Göğsünden yelpaze şeklinde keskin kristal parçalar fırlatır.', 9, 'projectile', 2.8, 'shoot', 'crystal', '#e0b0ff', 'crystal',
        { count: 7, spread: 60, speed: 16, pierce: true, kind: 'blade' }, tele('cone', 12, 0.9, 'self', 60)),
      sk('bkd_zirh', 'Kristal Zırh', 'Bedenini kalın bir kristal tabakasıyla kaplar.', 22, 'shield', 0, 'roar', 'crystal', '#f0c8ff', 'shield',
        { amount: 0.15, duration: 8 }, null, 2),
      sk('bkd_prizma', 'Prizma Işını', 'Göğsündeki prizmadan arenayı yaran dev bir ışın yayar.', 14, 'beam', 5, 'beam', 'light', '#ffe6ff', 'laser',
        { length: 16, width: 2.2, duration: 2.2, ticks: 8 }, tele('line', 16, 1.4, 'self', 2.2), 3),
    ],
  },
  b_zaman_bekcisi: {
    id: 'b_zaman_bekcisi', name: 'Devran', bossTitle: 'Zaman Bekçisi', kind: 'boss',
    desc: 'Zaman tapınağının ebedi bekçisi; her saniyeyi kendi asasıyla yönetir.',
    intro: 'Saatiniz doldu, ölümlüler.',
    base: { hp: 9500, atk: 135, def: 60, spd: 3.8 }, scale: 1.4, anim: 'mage', ai: 'boss', color: '#4ae0d0',
    model: { body: 'slim', height: 3.0, colors: { primary: '#6b4f2a', secondary: '#2c2418', accent: '#e8c46a', skin: '#8a7658', glow: '#4ae0d0' },
      parts: [{ type: 'robe', color: 'primary' }, { type: 'hood', color: 'secondary' }, { type: 'clock_halo', color: 'glow', glow: true, size: 1.5 },
        { type: 'time_staff', side: 'R', color: 'accent' }, { type: 'runes_orbit', color: 'glow', glow: true }, { type: 'bracers', color: 'accent' },
        { type: 'eyes_glow' }] },
    attack: { dmg: 1.2, range: 9, arc: 0, anim: 'cast', proj: { speed: 15, color: '#4ae0d0', size: 0.35, kind: 'orb' }, knock: 1, fx: 'time', sfx: 'magic' },
    phases: BOSS_PHASES('Zaman geriye akıyor!', 'Çağlar yarılıyor!'),
    skills: [
      sk('bzb_darbe', 'Kum Saati Darbesi', 'Asasını yere vurup çevresine zaman dalgası yayar.', 6, 'aoe', 2.4, 'slam', 'time', '#4ae0d0', 'magic',
        { radius: 4.5, hits: 1 }, tele('circle', 4.5, 0.9, 'self')),
      sk('bzb_isin', 'Zaman Işını', 'Asasından hedefe doğru delici bir zaman ışını yollar.', 8, 'beam', 3.2, 'beam', 'time', '#7af0e4', 'laser',
        { length: 14, width: 1.6, duration: 1.6, ticks: 6 }, tele('line', 14, 1.2, 'self', 1.6)),
      sk('bzb_kum', 'Kum Fırtınası', 'Hedef alanına zamanı aşındıran kum kasırgası indirir.', 10, 'storm', 3, 'cast', 'time', '#e8c46a', 'whoosh',
        { radius: 8, strikes: 8, interval: 0.22 }, tele('circle', 8, 1.2, 'target')),
      sk('bzb_durdur', 'Zaman Durdurma', 'Çevresindeki herkesin zamanını kısa süre dondurur.', 16, 'timestop', 1.5, 'roar', 'time', '#4ae0d0', 'magic',
        { radius: 7, duration: 2 }, tele('circle', 7, 1.6, 'self'), 2),
      sk('bzb_geri', 'Geri Sarma', 'Kendi zamanını geri sararak yaralarını kapatır.', 25, 'heal', 0, 'cast', 'time', '#a0fff4', 'heal',
        { amount: 0.08 }, null, 2),
      sk('bzb_yarik', 'Çağ Yarığı', 'Zamanda bir yarık açıp her şeyi içine çeker.', 15, 'vortex', 4, 'cast', 'void', '#4ae0d0', 'void',
        { radius: 7, duration: 3.5, pull: 5 }, tele('circle', 7, 1.3, 'target'), 3),
    ],
  },
  b_bocek_kralice: {
    id: 'b_bocek_kralice', name: 'Kovan Ana', bossTitle: 'Böcek Kraliçesi', kind: 'boss',
    desc: 'Kovan gezegeninin sayısız böcek ordusunu doğuran, tırpan kollu kraliçe.',
    intro: 'Kovanım açlıkla bekliyor!',
    base: { hp: 10500, atk: 125, def: 65, spd: 4.0 }, scale: 1.9, anim: 'heavy', ai: 'boss', color: '#9dff3a',
    model: { body: 'beast', height: 2.7, custom: 'queen', colors: { primary: '#2a3f1c', secondary: '#5f7d2a', accent: '#d6e84a', skin: '#1d2b14', glow: '#9dff3a' }, parts: [] },
    attack: { dmg: 1.3, range: 4, arc: 110, anim: 'slash', knock: 2, fx: 'nature', sfx: 'slash' },
    phases: BOSS_PHASES('Kovan öfkeleniyor!', 'Kraliçe çılgına döndü!'),
    skills: [
      sk('bbk_tirpan', 'Tırpan Kollar', 'Tırpan kollarıyla önündekileri art arda biçer.', 6, 'cone', 2.6, 'spin', 'nature', '#9dff3a', 'slash',
        { range: 5.5, arc: 110, hits: 2 }, tele('cone', 5.5, 0.9, 'self', 110)),
      sk('bbk_asit', 'Asit Yağmuru', 'Karnındaki keselerden hedef alanına asit damlaları fışkırtır.', 11, 'barrage', 3, 'shoot', 'nature', '#c8ff3a', 'water',
        { count: 12, radius: 7, interval: 0.1 }, tele('circle', 7, 1.3, 'target')),
      sk('bbk_kovan', 'Kovan Çağrısı', 'Yumurtalarını çatlatıp üç kabuk böcek çıkarır.', 18, 'summon', 1, 'summon', 'nature', '#9dff3a', 'roar',
        { count: 3, duration: 20, unit: { hp: 0.04, atk: 0.4, kind: 'drone', enemyId: 'm_bocek' } }),
      sk('bbk_zehir', 'Zehir Gölü', 'Hedefin altında yavaşlatan bir zehir gölü bırakır.', 13, 'zone', 3.2, 'cast', 'nature', '#7aff2a', 'water',
        { radius: 6, duration: 6, ticks: 12, slow: 0.5 }, tele('circle', 6, 1.0, 'target'), 2),
      sk('bbk_hucum', 'Kraliçe Hücumu', 'Bütün bacaklarıyla hedefe doğru ezici bir hücum yapar.', 10, 'dash', 4, 'charge', 'nature', '#d6e84a', 'dash',
        { dist: 14, width: 3.5 }, tele('line', 14, 1.2, 'self', 3.5), 3),
    ],
  },
  b_lav_titan: {
    id: 'b_lav_titan', name: 'Kızılkor', bossTitle: 'Lav Titanı', kind: 'boss',
    desc: 'Volkanın kalbinden doğan, damarlarında magma akan dev titan.',
    intro: 'Dünya benim ateşimle yeniden doğacak!',
    base: { hp: 13000, atk: 145, def: 75, spd: 3.1 }, scale: 2.0, anim: 'heavy', ai: 'boss', color: '#ff6a00',
    model: { body: 'brute', height: 3.0, colors: { primary: '#2a2422', secondary: '#4a3a33', accent: '#ff6a00', skin: '#1d1715', glow: '#ff8a1a' },
      parts: [{ type: 'lava_cracks' }, { type: 'flame_head', color: 'glow', glow: true }, { type: 'horns', color: 'secondary', size: 1.3 },
        { type: 'shoulder_spikes', color: 'secondary', size: 1.4 }, { type: 'gauntlets', color: 'secondary', size: 1.3 }, { type: 'eyes_glow' }] },
    attack: { dmg: 1.45, range: 4, arc: 100, anim: 'smash', knock: 4, fx: 'fire', sfx: 'hit_heavy' },
    phases: BOSS_PHASES('Magma kaynıyor!', 'Titan eriyor ve öfkeleniyor!'),
    skills: [
      sk('blt_darbe', 'Lav Darbesi', 'Yumruklarını yere indirerek lav dalgası yayar.', 7, 'aoe', 3, 'slam', 'fire', '#ff6a00', 'explosion',
        { radius: 5.5, hits: 1 }, tele('circle', 5.5, 1.0, 'self')),
      sk('blt_magma', 'Magma Topu', 'Hedefe doğru üç dev magma topu fırlatır.', 7, 'projectile', 2.6, 'shoot', 'fire', '#ff8a1a', 'fire',
        { count: 3, spread: 30, speed: 14, kind: 'orb' }, tele('cone', 12, 0.8, 'self', 30)),
      sk('blt_volkan', 'Volkan Patlaması', 'Omuzlarındaki kraterlerden çevreye lav kayaları yağdırır.', 12, 'storm', 3.6, 'roar', 'fire', '#ff4a00', 'explosion',
        { radius: 10, strikes: 10, interval: 0.2 }, tele('circle', 10, 1.4, 'self')),
      sk('blt_gol', 'Lav Gölü', 'Hedefin altında yakıcı bir lav gölü açar.', 14, 'zone', 3.4, 'slam', 'fire', '#ff5a00', 'fire',
        { radius: 6.5, duration: 7, ticks: 14, slow: 0.3 }, tele('circle', 6.5, 1.1, 'target'), 2),
      sk('blt_ofke', 'Erimiş Öfke', 'Bedeni akkor hâline gelir; güç ve zırhı artar.', 30, 'transform', 0, 'roar', 'fire', '#ffb02a', 'roar',
        { duration: 12, atk: 0.4, def: 0.3, scale: 1.15 }, null, 3),
    ],
  },
  b_hiclik_yildizi: {
    id: 'b_hiclik_yildizi', name: 'Hiçlik Yıldızı', bossTitle: 'Kozmik Boşluğun Kalbi', kind: 'boss',
    desc: 'Ölmüş bir yıldızın çöküşünden doğan, ışığı yutan bilinçli kara çekirdek.',
    intro: 'Her şey sonunda bana döner.',
    base: { hp: 12000, atk: 150, def: 70, spd: 3.4 }, scale: 1.6, anim: 'mage', ai: 'boss', fly: true, color: '#8a5bff',
    model: { body: 'cosmic', height: 3.4, custom: 'void_star', colors: { primary: '#07030f', secondary: '#1c1033', accent: '#6a3cff', skin: '#07030f', glow: '#b88bff' }, parts: [] },
    attack: { dmg: 1.2, range: 10, arc: 0, anim: 'cast', proj: { speed: 13, color: '#b88bff', size: 0.45, kind: 'orb' }, knock: 1.5, fx: 'void', sfx: 'void' },
    phases: BOSS_PHASES('Çekim gücü artıyor!', 'Süpernova yaklaşıyor!'),
    skills: [
      sk('bhy_isin', 'Hiçlik Işını', 'Çekirdeğinden her şeyi silen bir hiçlik ışını yayar.', 9, 'beam', 3.6, 'beam', 'void', '#b88bff', 'laser',
        { length: 18, width: 2, duration: 2, ticks: 8 }, tele('line', 18, 1.3, 'self', 2)),
      sk('bhy_patlama', 'Yıldız Patlaması', 'Çevresine üç dalga hâlinde yıldız enerjisi püskürtür.', 8, 'aoe', 3, 'roar', 'cosmic', '#e0c0ff', 'energy',
        { radius: 6, hits: 3, interval: 0.3 }, tele('circle', 6, 1.1, 'self')),
      sk('bhy_delik', 'Kara Delik', 'Hedefin bulunduğu yerde ışığı bile yutan bir kara delik açar.', 14, 'vortex', 3.8, 'cast', 'void', '#6a3cff', 'void',
        { radius: 7, duration: 4, pull: 6 }, tele('circle', 7, 1.3, 'target')),
      sk('bhy_yagmur', 'Kozmik Yağmur', 'Arenaya yıldız parçaları yağdırır.', 13, 'storm', 4, 'cast', 'cosmic', '#c0a0ff', 'explosion',
        { radius: 11, strikes: 14, interval: 0.15 }, tele('circle', 11, 1.4, 'self'), 2),
      sk('bhy_nova', 'Süpernova', 'Bütün enerjisini dev bir patlamayla dışarı salar.', 22, 'aoe', 6, 'roar', 'cosmic', '#ffffff', 'ult',
        { radius: 12, hits: 1 }, tele('circle', 12, 1.6, 'self'), 3),
    ],
  },
  b_robot_imparator: {
    id: 'b_robot_imparator', name: 'Demir Han', bossTitle: 'Robot İmparator', kind: 'boss',
    desc: 'Bütün makine ordularının tahtına oturan, çekirdeğinde yapay bir güneş taşıyan imparator.',
    intro: 'Organik çağ bugün sona eriyor.',
    base: { hp: 12500, atk: 140, def: 80, spd: 3.5 }, scale: 1.8, anim: 'gunner', ai: 'boss', color: '#ff2b3a',
    model: { body: 'robot', height: 3.0, colors: { primary: '#2f3542', secondary: '#15181f', accent: '#d4a73a', skin: '#2f3542', glow: '#ff2b3a' },
      parts: [{ type: 'crown', color: 'accent' }, { type: 'helmet_visor', color: 'secondary' }, { type: 'cape', color: 'glow' },
        { type: 'shoulder_rockets', color: 'accent' }, { type: 'arm_cannon', side: 'L', color: 'secondary' }, { type: 'greatsword', side: 'R', color: 'accent' },
        { type: 'chest_gem', color: 'glow', glow: true }, { type: 'boots_armored', color: 'secondary' }, { type: 'glow_lines', color: 'glow' }, { type: 'eyes_glow' }] },
    attack: { dmg: 1.35, range: 3.8, arc: 100, anim: 'slash', knock: 3, fx: 'tech', sfx: 'metal' },
    phases: BOSS_PHASES('Plazma çekirdeği devrede!', 'Yörünge silahları aktif!'),
    skills: [
      sk('bri_plazma', 'Plazma Topu', 'Kol topundan hedefe uzun bir plazma ışını ateşler.', 8, 'beam', 3.2, 'beam', 'tech', '#ff2b3a', 'laser',
        { length: 16, width: 1.8, duration: 1.5, ticks: 6 }, tele('line', 16, 1.1, 'self', 1.8)),
      sk('bri_roket', 'Roket Yağmuru', 'Omuz rampalarından hedef alanına roket yağdırır.', 11, 'barrage', 3.4, 'shoot', 'fire', '#ffb02a', 'explosion',
        { count: 12, radius: 8, interval: 0.12 }, tele('circle', 8, 1.3, 'target')),
      sk('bri_ordu', 'Mekanik Ordu', 'Savaş alanına iki robot asker ışınlar.', 20, 'summon', 1, 'summon', 'tech', '#d4a73a', 'metal',
        { count: 2, duration: 18, unit: { hp: 0.05, atk: 0.5, kind: 'turret', enemyId: 'm_robot' } }),
      sk('bri_kalkan', 'Plazma Kalkanı', 'Etrafında dönen kalkan dronlarıyla güçlü bir kalkan kurar.', 24, 'shield', 0, 'roar', 'tech', '#ff6a7a', 'shield',
        { amount: 0.18, duration: 8 }, null, 2),
      sk('bri_yorunge', 'Yörünge Lazeri', 'Uydudan arenanın dört bir yanına lazer indirtir.', 15, 'storm', 4.5, 'cast', 'tech', '#ff2b3a', 'laser',
        { radius: 12, strikes: 12, interval: 0.18 }, tele('circle', 12, 1.5, 'self'), 3),
    ],
  },
};

/* ================================================================== v2: villain factions, m2_* minions, e2_* elites */
// Six original villain factions. emblem = SVG path data in a 24×24 viewBox.
export const ENEMY_FACTIONS = {
  demir_lejyon: {
    id: 'demir_lejyon', name: 'Demir Lejyon', short: 'Lejyon', color: '#9aa4b5', glow: '#ff3344', elements: ['tech', 'lightning', 'physical'],
    desc: 'Robot İmparator\'un fabrikalarından çıkan, kalkan duvarları ve şimşek toplarıyla ilerleyen makine ordusu.',
    motto: 'Çelik yorulmaz.', bosses: ['b_robot_imparator', 'b_mekanik_ejder'],
    emblem: 'M12 2l2 3h3l1 3 3 2-1 3 1 3-3 2-1 3h-3l-2 3-2-3H7l-1-3-3-2 1-3-1-3 3-2 1-3h3zm0 6a4 4 0 1 0 0 8 4 4 0 1 0 0-8z',
  },
  golge_tarikati: {
    id: 'golge_tarikati', name: 'Gölge Tarikatı', short: 'Tarikat', color: '#7d3cff', glow: '#b07bff', elements: ['shadow', 'void'],
    desc: 'Işığı söndürmeye ant içmiş rahiplerin ve suikastçıların gizli tarikatı; müritlerini lanetlerle güçlendirir.',
    motto: 'Her ışık bir gün söner.', bosses: ['b_golge_lordu'],
    emblem: 'M12 3a9 9 0 1 0 9 9 7 7 0 1 1-9-9zm4 4l1 2 2 1-2 1-1 2-1-2-2-1 2-1z',
  },
  bocek_kovani: {
    id: 'bocek_kovani', name: 'Böcek Kovanı', short: 'Kovan', color: '#6fd34a', glow: '#9dff3a', elements: ['nature', 'poison'],
    desc: 'Kovan Ana\'nın sayısız yavrusu: asit tükürenler, iğneli arılar ve patlayan keseler sürü hâlinde saldırır.',
    motto: 'Kovan açtır.', bosses: ['b_bocek_kralice'],
    emblem: 'M12 2l8 5v10l-8 5-8-5V7zm0 5l-4 2.5v5L12 17l4-2.5v-5z',
  },
  zaman_muhafizlari: {
    id: 'zaman_muhafizlari', name: 'Zaman Muhafızları', short: 'Muhafız', color: '#e0b04a', glow: '#4ae0d0', elements: ['time', 'light'],
    desc: 'Zaman tapınağının bronz zırhlı bekçileri; saniyeleri büküp saldırılarını geri sararlar.',
    motto: 'Saat hep bizden yana.', bosses: ['b_zaman_bekcisi'],
    emblem: 'M6 2h12v2l-5 8 5 8v2H6v-2l5-8-5-8z',
  },
  bosluk_kultu: {
    id: 'bosluk_kultu', name: 'Boşluk Kültü', short: 'Kült', color: '#c04bff', glow: '#ff5ad8', elements: ['void', 'cosmic'],
    desc: 'Hiçlik Yıldızı\'na tapan, bedenlerini boşluğa adamış kâhinler ve ruhlar; yaralarını hiçlikle kapatırlar.',
    motto: 'Boşluk her şeyi bağışlar.', bosses: ['b_hiclik_yildizi'],
    emblem: 'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20zm0 6a4 4 0 1 1 0 8 4 4 0 1 1 0-8z',
  },
  kizil_cete: {
    id: 'kizil_cete', name: 'Kızıl Çete', short: 'Çete', color: '#ff2a4a', glow: '#ffd23a', elements: ['fire', 'tech', 'physical'],
    desc: 'Metropolün arka sokaklarını yöneten, çalıntı teknolojiyle silahlanmış kanunsuz çete.',
    motto: 'Sokak bizimdir.', bosses: [],
    emblem: 'M12 2c2 4 6 5 6 11a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3-1-3 0-5 0-7z',
  },
};
export const FACTION_IDS = Object.keys(ENEMY_FACTIONS);
// The overarching villain council of the v1 story (used by some b2_* bosses as their faction); not one of the six playable-against factions.
const COUNCIL = {
  id: 'karanlik_konsey', name: 'Karanlık Konsey', short: 'Konsey', color: '#ff2a4a', glow: '#ff6a8a', elements: ['cosmic', 'void', 'chaos'],
  desc: 'Çoklu evreni kırmaya ant içmiş gölgeli efendiler; altı fraksiyonun hepsini perde arkasından yönetir.', motto: 'Evrenler bizim için kırılır.', bosses: [],
  emblem: 'M12 2l3 6 6 1-4.5 4 1 6.5L12 16l-5.5 3.5 1-6.5L3 9l6-1z',
};
/** Faction record for any faction id an enemy may carry (the six ENEMY_FACTIONS + 'karanlik_konsey'), or null. */
export function factionInfo(id) { return ENEMY_FACTIONS[id] || (id === COUNCIL.id ? COUNCIL : null); }

// v1 enemies get faction/element/tier metadata (purely additive; v1 fields untouched). null faction = unaffiliated wild creature.
const V1_META = {
  m_robot: ['demir_lejyon', 'tech', 1], m_golge: ['golge_tarikati', 'shadow', 1], m_bocek: ['bocek_kovani', 'nature', 1],
  m_zaman: ['zaman_muhafizlari', 'time', 1], m_lav: [null, 'fire', 1], m_kristal: [null, 'crystal', 1], m_nisanci: ['kizil_cete', 'tech', 1],
  m_drone: ['demir_lejyon', 'fire', 1], e_komutan: ['demir_lejyon', 'physical', 1], e_dev_robot: ['demir_lejyon', 'tech', 2],
  e_golge_sovalye: ['golge_tarikati', 'shadow', 1], e_buyucu: ['golge_tarikati', 'shadow', 2],
  b_mekanik_ejder: ['demir_lejyon', 'fire', 1], b_golge_lordu: ['golge_tarikati', 'shadow', 1], b_kristal_dev: [null, 'crystal', 2],
  b_zaman_bekcisi: ['zaman_muhafizlari', 'time', 2], b_bocek_kralice: ['bocek_kovani', 'nature', 1], b_lav_titan: [null, 'fire', 2],
  b_hiclik_yildizi: ['bosluk_kultu', 'void', 3], b_robot_imparator: ['demir_lejyon', 'tech', 3],
};
for (const [id, [faction, element, tier]] of Object.entries(V1_META)) {
  const d = ENEMIES[id]; if (!d) continue;
  if (d.faction === undefined) d.faction = faction;
  if (!d.element) d.element = element;
  if (!d.tier) d.tier = tier;
}

// Explosion skill used by charger bombers (ai.js casts the first 'aoe' skill when a charger detonates).
const boom = (id, name, power, radius, fx, color) => sk(id, name, 'Hedefe ulaşınca ya da öldüğünde patlayarak çevresine hasar verir.', 30, 'aoe', power, 'slam', fx, color, 'explosion', { radius, hits: 1 });

// def fields beyond v1: faction, element (CONTRACT_V2 §4), tier (1..5, see ENEMY_TIERS), role ('blocker'|'healer'|'buffer'|'bomber'|'flyer'|'sniper'|'assassin'|'brute'|'caster'|'commander'),
// fly (flying unit; hoverBuiltIn = metres the MODEL itself already floats above y=0; flyHeight = extra hover altitude for ai.js, kept low (0.8-0.9)
// because the body already floats), 
// block (frontal guard: blockFrac damage reduction inside blockArc degrees), explode (charger bombers), keepDist (ranged spacing).
const V2_DEFS = {
  // ================= MINIONS (16) =================
  // --- Demir Lejyon
  m2_kalkan_birimi: {
    id: 'm2_kalkan_birimi', name: 'Kalkan Birimi', kind: 'minion', faction: 'demir_lejyon', element: 'tech', tier: 1, role: 'blocker',
    desc: 'Önündeki kule kalkanıyla saldırıları karşılayan, cephe hattını tutan ağır robot.',
    base: { hp: 520, atk: 40, def: 55, spd: 3.1 }, scale: 1, anim: 'heavy', ai: 'melee', color: '#ff4a4a',
    block: true, blockFrac: 0.7, blockArc: 110,
    model: { body: 'robot', height: 1.95, colors: { primary: '#4d5566', secondary: '#23272f', accent: '#e8c040', skin: '#3a4150', glow: '#ff3344' },
      parts: [{ type: 'helmet_visor', color: 'secondary' }, { type: 'chest_plate', color: 'primary' }, { type: 'shoulder_pads', color: 'accent' },
        { type: 'batons', side: 'R', color: 'glow', glow: true }, { type: 'boots_armored', color: 'secondary' }, { type: 'eyes_glow' }, { type: 'leg_armor', color: 'secondary' }] },
    attack: { dmg: 1.0, range: 1.9, arc: 80, anim: 'smash', knock: 2, fx: 'tech', sfx: 'metal', element: 'tech' },
  },
  m2_tamir_dronu: {
    id: 'm2_tamir_dronu', name: 'Tamir Dronu', kind: 'minion', faction: 'demir_lejyon', element: 'tech', tier: 2, role: 'healer',
    desc: 'Hasarlı robotların üstünde süzülüp onarım ışınıyla zırhlarını kaynatan uçan destek dronu.',
    base: { hp: 220, atk: 28, def: 18, spd: 5.2 }, scale: 1, anim: 'flyer', ai: 'ranged', keepDist: 9, fly: true, hoverBuiltIn: 1.5, flyHeight: 0.8, color: '#4dff9a',
    model: { body: 'robot', height: 1.9, custom: 'repair_drone', colors: { primary: '#d8dee8', secondary: '#2a2f38', accent: '#4dff9a', skin: '#8a94a6', glow: '#4dff9a' }, parts: [] },
    attack: { dmg: 0.8, range: 10, arc: 0, anim: 'shoot', proj: { speed: 18, color: '#4dff9a', size: 0.14, kind: 'bolt' }, knock: 0.2, fx: 'tech', sfx: 'laser', element: 'tech' },
    skills: [sk('m2t_onarim', 'Onarım Işını', 'Yakındaki müttefik makinelerin zırhını onarır.', 9, 'heal', 0, 'cast', 'tech', '#4dff9a', 'heal', { amount: 0.1, team: true, radius: 9 })],
  },
  m2_kivilcim_topcusu: {
    id: 'm2_kivilcim_topcusu', name: 'Kıvılcım Topçusu', kind: 'minion', faction: 'demir_lejyon', element: 'lightning', tier: 1, role: 'sniper',
    desc: 'Sırtındaki tesla bobininden beslenen kol topuyla uzaktan şimşek atan robot topçu.',
    base: { hp: 270, atk: 50, def: 22, spd: 3.4 }, scale: 1, anim: 'gunner', ai: 'ranged', keepDist: 10, color: '#5ad8ff',
    model: { body: 'robot', height: 1.8, colors: { primary: '#39414f', secondary: '#1c2027', accent: '#5ad8ff', skin: '#39414f', glow: '#7ae8ff' },
      parts: [{ type: 'helmet_full', color: 'secondary' }, { type: 'arm_cannon', side: 'R', color: 'secondary' }, { type: 'backpack', color: 'secondary' },
        { type: 'glow_lines', color: 'glow' }, { type: 'eyes_glow' }, { type: 'harness', color: 'accent' }] },
    attack: { dmg: 1.0, range: 12, arc: 0, anim: 'shoot', proj: { speed: 24, color: '#7ae8ff', size: 0.16, kind: 'bolt' }, knock: 0.4, fx: 'lightning', sfx: 'thunder', element: 'lightning' },
  },
  // --- Gölge Tarikatı
  m2_golge_rahibi: {
    id: 'm2_golge_rahibi', name: 'Gölge Rahibi', kind: 'minion', faction: 'golge_tarikati', element: 'shadow', tier: 2, role: 'buffer',
    desc: 'Kara mumlarının alevini müritlerine üfleyerek onları öfkeyle dolduran tarikat rahibi.',
    base: { hp: 300, atk: 38, def: 24, spd: 3.4 }, scale: 1, anim: 'mage', ai: 'ranged', keepDist: 8, color: '#b07bff',
    model: { body: 'slim', height: 1.9, colors: { primary: '#1d1428', secondary: '#3a2552', accent: '#c9a24a', skin: '#4a3d55', glow: '#b07bff' },
      parts: [{ type: 'robe', color: 'primary' }, { type: 'hood', color: 'secondary' }, { type: 'book', side: 'L', color: 'accent' }, { type: 'eyes_glow' },
        { type: 'mask_plague', color: 'accent' }, { type: 'sash', color: 'accent' }] },
    attack: { dmg: 0.9, range: 9, arc: 0, anim: 'cast', proj: { speed: 13, color: '#b07bff', size: 0.22, kind: 'orb' }, knock: 0.3, fx: 'shadow', sfx: 'magic', element: 'shadow' },
    skills: [sk('m2r_ofke', 'Kara Mum Duası', 'Yakındaki müttefiklerin saldırı gücünü artırır.', 14, 'buff', 0, 'roar', 'shadow', '#b07bff', 'magic', { stat: 'atk', value: 0.2, duration: 8, team: true })],
  },
  m2_golge_suikastci: {
    id: 'm2_golge_suikastci', name: 'Gölge Suikastçı', kind: 'minion', faction: 'golge_tarikati', element: 'shadow', tier: 2, role: 'assassin',
    desc: 'Duman gibi süzülüp ikiz hançerleriyle arkadan vuran, çevik tarikat katili.',
    base: { hp: 250, atk: 58, def: 18, spd: 5.6 }, scale: 1, anim: 'acrobat', ai: 'melee', flank: true, color: '#8a4bff',
    model: { body: 'slim', height: 1.8, colors: { primary: '#120e1a', secondary: '#2a2238', accent: '#6a42b8', skin: '#2a2238', glow: '#c08bff' },
      parts: [{ type: 'hood', color: 'primary' }, { type: 'mask_full', color: 'secondary' }, { type: 'daggers', side: 'both', color: 'glow', glow: true },
        { type: 'scarf', color: 'accent' }, { type: 'eyes_glow' }, { type: 'boots_spike', color: 'secondary' }] },
    attack: { dmg: 1.1, range: 1.7, arc: 100, anim: 'slash', knock: 0.4, fx: 'shadow', sfx: 'slash', element: 'shadow' },
  },
  m2_kara_kuzgun: {
    id: 'm2_kara_kuzgun', name: 'Kara Kuzgun', kind: 'minion', faction: 'golge_tarikati', element: 'shadow', tier: 1, role: 'flyer',
    desc: 'Tarikatın gölgeden dokuduğu, gökten pençeleriyle dalan dev kuzgun.',
    base: { hp: 200, atk: 44, def: 16, spd: 6.0 }, scale: 1, anim: 'flyer', ai: 'melee', fly: true, hoverBuiltIn: 1.55, flyHeight: 0.8, color: '#a86bff',
    model: { body: 'beast', height: 1.9, custom: 'raven', colors: { primary: '#0d0a14', secondary: '#231a33', accent: '#d9a63a', skin: '#2d2342', glow: '#c08bff' }, parts: [] },
    attack: { dmg: 1.0, range: 1.9, arc: 90, anim: 'slash', knock: 0.6, fx: 'shadow', sfx: 'whoosh', element: 'shadow' },
  },
  // --- Böcek Kovanı
  m2_igne_ari: {
    id: 'm2_igne_ari', name: 'İğne Arı', kind: 'minion', faction: 'bocek_kovani', element: 'poison', tier: 1, role: 'flyer',
    desc: 'Vızıldayarak havada süzülen ve zehirli iğnelerini uzaktan fırlatan kovan arısı.',
    base: { hp: 210, atk: 46, def: 18, spd: 6.2 }, scale: 1, anim: 'flyer', ai: 'ranged', keepDist: 8, fly: true, hoverBuiltIn: 1.45, flyHeight: 0.9, color: '#e8d23a',
    model: { body: 'beast', height: 1.8, custom: 'wasp', colors: { primary: '#1d2210', secondary: '#e8c22a', accent: '#9dff3a', skin: '#2a2f18', glow: '#c8ff3a' }, parts: [] },
    attack: { dmg: 0.95, range: 10, arc: 0, anim: 'shoot', proj: { speed: 20, color: '#c8ff3a', size: 0.1, kind: 'arrow' }, knock: 0.2, fx: 'nature', sfx: 'shoot', element: 'poison' },
  },
  m2_asit_tukuren: {
    id: 'm2_asit_tukuren', name: 'Asit Tükürücü', kind: 'minion', faction: 'bocek_kovani', element: 'poison', tier: 1, role: 'caster',
    desc: 'Boğazındaki asit keselerini şişirip yakıcı salgı fışkırtan dik duruşlu kovan böceği.',
    base: { hp: 300, atk: 48, def: 26, spd: 3.6 }, scale: 1.1, anim: 'heavy', ai: 'ranged', keepDist: 8, color: '#9dff3a',
    model: { body: 'beast', height: 1.4, custom: 'spitter', colors: { primary: '#263d18', secondary: '#4f6a22', accent: '#d6e84a', skin: '#1a2611', glow: '#a8ff2a' }, parts: [] },
    attack: { dmg: 1.0, range: 9, arc: 0, anim: 'shoot', proj: { speed: 12, color: '#a8ff2a', size: 0.28, kind: 'orb' }, knock: 0.3, fx: 'nature', sfx: 'water', element: 'poison' },
  },
  m2_siskin_kese: {
    id: 'm2_siskin_kese', name: 'Şişkin Kese', kind: 'minion', faction: 'bocek_kovani', element: 'poison', tier: 1, role: 'bomber',
    desc: 'Sırtında zehirli gazla dolu dev bir kese taşıyan; hedefine koşup patlayan kovan böceği.',
    base: { hp: 190, atk: 42, def: 14, spd: 5.0 }, scale: 1, anim: 'heavy', ai: 'charger', color: '#b8ff3a',
    explode: { radius: 3, mult: 2.4, fuse: 0.7, fx: 'nature', sfx: 'explosion', onDeath: true, element: 'poison' },
    model: { body: 'beast', height: 1.2, custom: 'bloater', colors: { primary: '#2f4a1f', secondary: '#6b5a2a', accent: '#d6e84a', skin: '#1d2b14', glow: '#c8ff3a' }, parts: [] },
    attack: { dmg: 0.7, range: 1.6, arc: 110, anim: 'smash', knock: 1, fx: 'nature', sfx: 'hit', element: 'poison' },
    skills: [boom('m2k_patla', 'Zehir Kesesi', 2.4, 3, 'nature', '#c8ff3a')],
  },
  // --- Zaman Muhafızları
  m2_saat_nobetcisi: {
    id: 'm2_saat_nobetcisi', name: 'Saat Nöbetçisi', kind: 'minion', faction: 'zaman_muhafizlari', element: 'time', tier: 2, role: 'blocker',
    desc: 'Dönen akrepli bronz kalkanıyla darbeleri durduran, tapınak kapılarının nöbetçisi.',
    base: { hp: 540, atk: 42, def: 58, spd: 3.0 }, scale: 1, anim: 'swords', ai: 'melee', color: '#e0b04a',
    block: true, blockFrac: 0.7, blockArc: 110,
    model: { body: 'heavy', height: 2.0, colors: { primary: '#8a6a35', secondary: '#3c2f1e', accent: '#e8c46a', skin: '#6b5638', glow: '#4ae0d0' },
      parts: [{ type: 'helmet_full', color: 'accent' }, { type: 'shoulder_pads', color: 'accent' }, { type: 'spear', side: 'R', color: 'accent' },
        { type: 'greaves', color: 'accent' }, { type: 'eyes_glow' }, { type: 'tabard', color: 'secondary' }] },
    attack: { dmg: 1.0, range: 2.4, arc: 50, anim: 'thrust', knock: 1.2, fx: 'time', sfx: 'metal', element: 'time' },
  },
  m2_kum_okcusu: {
    id: 'm2_kum_okcusu', name: 'Kum Okçusu', kind: 'minion', faction: 'zaman_muhafizlari', element: 'time', tier: 2, role: 'sniper',
    desc: 'Kum saatinden dökülen tanelerle oklarını yavaşlatıcı zaman tozuna bulayan okçu.',
    base: { hp: 260, atk: 52, def: 20, spd: 3.6 }, scale: 1, anim: 'gunner', ai: 'ranged', keepDist: 10, color: '#4ae0d0',
    model: { body: 'slim', height: 1.85, colors: { primary: '#7a5f33', secondary: '#33291b', accent: '#e8c46a', skin: '#6b5638', glow: '#4ae0d0' },
      parts: [{ type: 'hood', color: 'secondary' }, { type: 'bow', side: 'L', color: 'accent' }, { type: 'scarf', color: 'primary' }, { type: 'bracers', color: 'accent' },
        { type: 'eyes_glow' }, { type: 'quiver', color: 'secondary' }] },
    attack: { dmg: 1.05, range: 13, arc: 0, anim: 'shoot', proj: { speed: 26, color: '#4ae0d0', size: 0.1, kind: 'arrow' }, knock: 0.3, fx: 'time', sfx: 'shoot', element: 'time',
      status: { id: 'slow', chance: 0.25, time: 2 } },
  },
  // --- Boşluk Kültü
  m2_bosluk_ruhu: {
    id: 'm2_bosluk_ruhu', name: 'Boşluk Ruhu', kind: 'minion', faction: 'bosluk_kultu', element: 'void', tier: 3, role: 'flyer',
    desc: 'Kültün kurban ettiği ruhlardan geriye kalan, pelerinli ve yüzsüz uçan hayalet.',
    base: { hp: 230, atk: 47, def: 16, spd: 5.5 }, scale: 1, anim: 'flyer', ai: 'ranged', keepDist: 7, fly: true, hoverBuiltIn: 1.15, flyHeight: 0.9, color: '#ff5ad8',
    model: { body: 'cosmic', height: 2.1, custom: 'wraith', colors: { primary: '#0b0614', secondary: '#24123a', accent: '#c04bff', skin: '#140a22', glow: '#ff6ae0' }, parts: [] },
    attack: { dmg: 1.0, range: 9, arc: 0, anim: 'cast', proj: { speed: 14, color: '#ff6ae0', size: 0.26, kind: 'orb', homing: 0.6 }, knock: 0.4, fx: 'void', sfx: 'void', element: 'void' },
  },
  m2_hiclik_sifacisi: {
    id: 'm2_hiclik_sifacisi', name: 'Hiçlik Şifacısı', kind: 'minion', faction: 'bosluk_kultu', element: 'cosmic', tier: 3, role: 'healer',
    desc: 'Yaraları boşlukla doldurarak kapatan, sırtında dönen bir yıldız halkası taşıyan kült şifacısı.',
    base: { hp: 290, atk: 34, def: 22, spd: 3.5 }, scale: 1, anim: 'mage', ai: 'ranged', keepDist: 9, color: '#d08bff',
    model: { body: 'cosmic', height: 1.9, colors: { primary: '#1a0f2e', secondary: '#3b1f5c', accent: '#ff6ae0', skin: '#2a1c40', glow: '#e0b0ff' },
      parts: [{ type: 'robe', color: 'secondary' }, { type: 'halo', color: 'glow', glow: true }, { type: 'orb', side: 'R', color: 'glow', glow: true },
        { type: 'eyes_glow' }, { type: 'third_eye', color: 'accent' }] },
    attack: { dmg: 0.85, range: 9, arc: 0, anim: 'cast', proj: { speed: 13, color: '#e0b0ff', size: 0.22, kind: 'orb' }, knock: 0.3, fx: 'cosmic', sfx: 'magic', element: 'cosmic' },
    skills: [sk('m2h_sifa', 'Hiçlik Şifası', 'Yakındaki müttefiklerin yaralarını boşluk enerjisiyle kapatır.', 10, 'heal', 0, 'cast', 'cosmic', '#e0b0ff', 'heal', { amount: 0.09, team: true, radius: 9 })],
  },
  // --- Kızıl Çete
  m2_cete_kabadayisi: {
    id: 'm2_cete_kabadayisi', name: 'Çete Kabadayısı', kind: 'minion', faction: 'kizil_cete', element: 'physical', tier: 1, role: 'brute',
    desc: 'Çivili sopasını sallayarak yolunu açan, iri yarı Kızıl Çete fedaisi.',
    base: { hp: 430, atk: 56, def: 32, spd: 4.0 }, scale: 1, anim: 'brawler', ai: 'melee', color: '#ff2a4a',
    model: { body: 'brute', height: 2.0, colors: { primary: '#3a1418', secondary: '#1b1b1f', accent: '#ffd23a', skin: '#b07a5a', glow: '#ff2a4a', hair: '#ff2a4a' },
      parts: [{ type: 'hair_spiky', color: 'hair' }, { type: 'goggles', color: 'accent' }, { type: 'fur_collar', color: 'secondary' }, { type: 'belt', color: 'accent' },
        { type: 'knee_spikes', color: 'accent' }, { type: 'gauntlets', side: 'L', color: 'secondary' }] },
    attack: { dmg: 1.15, range: 2.0, arc: 100, anim: 'smash', knock: 2, fx: 'physical', sfx: 'hit_heavy', element: 'physical' },
  },
  m2_cete_tetikcisi: {
    id: 'm2_cete_tetikcisi', name: 'Çete Tetikçisi', kind: 'minion', faction: 'kizil_cete', element: 'fire', tier: 1, role: 'sniper',
    desc: 'Neon ceketli, iki elinde ısı mermili tabancalarla sokak köşelerinden ateş eden tetikçi.',
    base: { hp: 260, atk: 50, def: 20, spd: 4.2 }, scale: 1, anim: 'gunner', ai: 'ranged', keepDist: 8, color: '#ff6a3a',
    model: { body: 'athletic', height: 1.8, colors: { primary: '#1a1a22', secondary: '#ff2a4a', accent: '#ffd23a', skin: '#c08a68', glow: '#ff5a3a', hair: '#141414' },
      parts: [{ type: 'mask_eye', color: 'secondary' }, { type: 'pistol', side: 'both', color: 'secondary' }, { type: 'scarf', color: 'secondary' },
        { type: 'belt', color: 'accent' }, { type: 'boots_armored', color: 'primary' }, { type: 'hood_tech', color: 'primary' }] },
    attack: { dmg: 0.95, range: 11, arc: 0, anim: 'shoot', proj: { speed: 26, color: '#ff8a3a', size: 0.1, kind: 'bullet' }, knock: 0.3, fx: 'fire', sfx: 'shoot', element: 'fire' },
  },
  m2_patlayici_kurye: {
    id: 'm2_patlayici_kurye', name: 'Patlayıcı Kurye', kind: 'minion', faction: 'kizil_cete', element: 'fire', tier: 2, role: 'bomber',
    desc: 'Sırt çantasına sarılı bombalarla tekerlekli botlarıyla hedefe dalan çılgın kurye.',
    base: { hp: 180, atk: 44, def: 14, spd: 6.4 }, scale: 1, anim: 'acrobat', ai: 'charger', color: '#ff7a1a',
    explode: { radius: 3.2, mult: 2.6, fuse: 0.6, fx: 'fire', sfx: 'explosion', onDeath: true, element: 'fire' },
    model: { body: 'slim', height: 1.75, colors: { primary: '#2a2a33', secondary: '#ff2a4a', accent: '#ffd23a', skin: '#c08a68', glow: '#ff3a1a', hair: '#ffd23a' },
      parts: [{ type: 'goggles', color: 'accent' }, { type: 'hair_spiky', color: 'hair' }, { type: 'scarf', color: 'secondary' }, { type: 'backpack', color: 'primary' },
        { type: 'belt', color: 'accent' }, { type: 'roller_boots', color: 'secondary' }] },
    attack: { dmg: 0.7, range: 1.6, arc: 110, anim: 'kick', knock: 1, fx: 'fire', sfx: 'kick', element: 'fire' },
    skills: [boom('m2p_patla', 'Bomba Paketi', 2.6, 3.2, 'fire', '#ff7a1a')],
  },

  // ================= ELITES (8) — two skills each (v1 + v2 SkillTypes), telegraphed =================
  e2_demir_yargic: {
    id: 'e2_demir_yargic', name: 'Demir Yargıç', kind: 'elite', faction: 'demir_lejyon', element: 'physical', tier: 2, role: 'brute',
    desc: 'Dev tokmağıyla "hüküm" veren, zemini yarıp mayın döşeyen Lejyon infaz robotu.',
    base: { hp: 1750, atk: 82, def: 64, spd: 3.2 }, scale: 1, anim: 'heavy', ai: 'melee', color: '#ff3344',
    model: { body: 'robot', height: 2.55, colors: { primary: '#3d4452', secondary: '#1b1f26', accent: '#d4a73a', skin: '#3d4452', glow: '#ff3344' },
      parts: [{ type: 'helmet_full', color: 'secondary' }, { type: 'shoulder_pads', color: 'accent', size: 1.3 }, { type: 'chest_plate', color: 'accent' },
        { type: 'cape', color: 'glow' }, { type: 'boots_armored', color: 'secondary' }, { type: 'gauntlets', color: 'secondary' }, { type: 'eyes_glow' }] },
    attack: { dmg: 1.3, range: 2.6, arc: 100, anim: 'smash', knock: 3, fx: 'physical', sfx: 'hit_heavy', element: 'physical' },
    skills: [
      sk('e2dy_hukum', 'Hüküm Dalgası', 'Tokmağını yere vurup önüne doğru ilerleyen bir şok dalgası yollar.', 8, 'shockwave', 2.6, 'slam', 'physical', '#ff5a3a', 'hit_heavy',
        { length: 13, width: 2.6, speed: 15 }, tele('line', 13, 1.0, 'self', 2.6)),
      sk('e2dy_mayin', 'Ceza Mayınları', 'Hedefin çevresine kısa sürede kurulan patlayıcı mayınlar fırlatır.', 12, 'mine', 2.2, 'shoot', 'tech', '#ff3344', 'explosion',
        { count: 5, radius: 2.2, arm: 0.8, spread: 4.5 }, tele('circle', 4.5, 1.1, 'target')),
    ],
  },
  e2_simsek_muhafizi: {
    id: 'e2_simsek_muhafizi', name: 'Şimşek Muhafızı', kind: 'elite', faction: 'demir_lejyon', element: 'lightning', tier: 3, role: 'caster',
    desc: 'Omuzlarındaki tesla bobinleriyle zincirleme şimşekler savuran, mızraklı Lejyon muhafızı.',
    base: { hp: 1450, atk: 84, def: 50, spd: 3.6 }, scale: 1, anim: 'swords', ai: 'ranged', keepDist: 7, color: '#5ad8ff',
    model: { body: 'robot', height: 2.35, colors: { primary: '#2f3a4a', secondary: '#161b22', accent: '#5ad8ff', skin: '#2f3a4a', glow: '#9af0ff' },
      parts: [{ type: 'helmet_visor', color: 'secondary' }, { type: 'chest_gem', color: 'glow', glow: true }, { type: 'electric_arcs', color: 'glow' },
        { type: 'greaves', color: 'secondary' }, { type: 'glaive', side: 'R', color: 'accent' }, { type: 'glow_lines', color: 'glow' }, { type: 'eyes_glow' }] },
    attack: { dmg: 1.1, range: 9, arc: 0, anim: 'cast', proj: { speed: 22, color: '#9af0ff', size: 0.2, kind: 'bolt' }, knock: 0.6, fx: 'lightning', sfx: 'thunder', element: 'lightning' },
    skills: [
      sk('e2sm_zincir', 'Zincir Şimşek', 'Hedeften hedefe sıçrayan ve her sıçrayışta zayıflayan bir şimşek fırlatır.', 7, 'chain', 2.4, 'cast', 'lightning', '#9af0ff', 'thunder',
        { jumps: 4, range: 6, decay: 0.8 }, tele('circle', 3, 0.9, 'target'), 1),
      sk('e2sm_tarama', 'Tesla Taraması', 'Mızrağından geniş bir yay çizen elektrik ışını savurur.', 11, 'beam_sweep', 3, 'beam', 'lightning', '#5ad8ff', 'laser',
        { length: 12, width: 1.6, arc: 110, duration: 1.8 }, tele('cone', 12, 1.2, 'self', 110), 1),
    ],
  },
  e2_tarikat_basrahibi: {
    id: 'e2_tarikat_basrahibi', name: 'Tarikat Başrahibi', kind: 'elite', faction: 'golge_tarikati', element: 'shadow', tier: 2, role: 'caster',
    desc: 'Etrafında süzülen üç gölge gözüyle her şeyi gören; düşmanlarının canını emip gölge ikizleri yaratan başrahip.',
    base: { hp: 1400, atk: 80, def: 46, spd: 3.4 }, scale: 1, anim: 'mage', ai: 'ranged', keepDist: 8, color: '#b46bff',
    model: { body: 'slim', height: 2.3, colors: { primary: '#140e1f', secondary: '#33204a', accent: '#d9a63a', skin: '#4a3a5a', glow: '#c48bff' },
      parts: [{ type: 'robe', color: 'primary' }, { type: 'hood', color: 'secondary' }, { type: 'crown', color: 'accent' }, { type: 'staff', side: 'R', color: 'accent' },
        { type: 'runes_orbit', color: 'glow', glow: true }, { type: 'eyes_glow' }] }, // v3: cape dropped (robe already floor-long; ≤ 40k tris)
    attack: { dmg: 1.1, range: 10, arc: 0, anim: 'cast', proj: { speed: 14, color: '#c48bff', size: 0.28, kind: 'orb' }, knock: 0.5, fx: 'shadow', sfx: 'magic', element: 'shadow' },
    skills: [
      sk('e2tb_emme', 'Ruh Emme', 'Çevresindeki düşmanların canını emip kendine aktaran karanlık bir halka açar.', 10, 'drain', 2.2, 'cast', 'shadow', '#c48bff', 'void',
        { radius: 5, duration: 3, lifesteal: 0.5 }, tele('circle', 5, 1.1, 'self'), 1),
      sk('e2tb_ikiz', 'Gölge İkizleri', 'Kendi gölgesinden saldıran iki ikiz yaratır.', 18, 'clone', 1.2, 'summon', 'shadow', '#8a4bff', 'void',
        { count: 2, duration: 10 }, null, 1),
    ],
  },
  e2_kovan_muhafizi: {
    id: 'e2_kovan_muhafizi', name: 'Kovan Muhafızı', kind: 'elite', faction: 'bocek_kovani', element: 'nature', tier: 2, role: 'brute',
    desc: 'Boynuzuyla toprağı yarıp yerden diken fışkırtan, kabuğu çelikten sert dev kovan böceği.',
    base: { hp: 1850, atk: 76, def: 66, spd: 3.3 }, scale: 1.35, anim: 'heavy', ai: 'melee', color: '#9dff3a',
    model: { body: 'beast', height: 1.6, custom: 'beetle_tank', colors: { primary: '#1f3315', secondary: '#4a6a20', accent: '#d6e84a', skin: '#141f0d', glow: '#9dff3a' }, parts: [] },
    attack: { dmg: 1.3, range: 2.6, arc: 90, anim: 'smash', knock: 3, fx: 'nature', sfx: 'hit_heavy', element: 'nature' },
    skills: [
      sk('e2km_diken', 'Kabuk Dikenleri', 'Önüne doğru sıra sıra yerden sivri kabuk dikenleri fışkırtır.', 9, 'ground_spike', 2.6, 'slam', 'nature', '#9dff3a', 'crystal',
        { count: 6, length: 11 }, tele('line', 11, 1.0, 'self', 2)),
      sk('e2km_firlat', 'Boynuz Savuruşu', 'Boynuzuyla çevresindekileri havaya fırlatır.', 12, 'air_launch', 2.2, 'charge', 'nature', '#d6e84a', 'hit_heavy',
        { radius: 4, height: 4 }, tele('circle', 4, 1.0, 'self')),
    ],
  },
  e2_cag_sovalyesi: {
    id: 'e2_cag_sovalyesi', name: 'Çağ Şövalyesi', kind: 'elite', faction: 'zaman_muhafizlari', element: 'time', tier: 4, role: 'assassin',
    desc: 'Zamanın aralarında kaybolup üç farklı anda birden vuran; yaralanınca kendi zamanını geri saran şövalye.',
    base: { hp: 1500, atk: 86, def: 54, spd: 4.4 }, scale: 1, anim: 'swords', ai: 'melee', color: '#4ae0d0',
    model: { body: 'athletic', height: 2.3, colors: { primary: '#7a5a2a', secondary: '#2c2418', accent: '#e8c46a', skin: '#6b5638', glow: '#4ae0d0' },
      parts: [{ type: 'helmet_full', color: 'accent' }, { type: 'shoulder_spikes', color: 'accent' }, { type: 'cape', color: 'secondary' },
        { type: 'clock_halo', color: 'glow', glow: true }, { type: 'sword', side: 'R', color: 'glow' }, { type: 'eyes_glow' }] },
    attack: { dmg: 1.25, range: 2.4, arc: 100, anim: 'slash', knock: 1.5, fx: 'time', sfx: 'slash', element: 'time' },
    skills: [
      sk('e2cs_an', 'Üç An Darbesi', 'Zamanda sıçrayarak hedefe üç farklı açıdan art arda saldırır.', 9, 'blink_strike', 2.7, 'dash', 'time', '#4ae0d0', 'slash',
        { hits: 3, range: 9 }, tele('circle', 3, 0.9, 'target')),
      sk('e2cs_geri', 'Geri Sarma', 'Kendi zamanını birkaç saniye geri sarar; kaybettiği canı ve yerini geri alır.', 20, 'time_rewind', 0, 'cast', 'time', '#a0fff4', 'magic',
        { seconds: 3 }, null),
    ],
  },
  e2_bosluk_kahini: {
    id: 'e2_bosluk_kahini', name: 'Boşluk Kâhini', kind: 'elite', faction: 'bosluk_kultu', element: 'void', tier: 4, role: 'caster',
    desc: 'Arkasında açılan dev boşluk gözüyle geleceği okuyan; gökten hiçlik yağdıran havada süzülen kâhin.',
    base: { hp: 1350, atk: 86, def: 44, spd: 3.5 }, scale: 1, anim: 'mage', ai: 'ranged', keepDist: 9, fly: true, hoverBuiltIn: 0.9, flyHeight: 0.8, color: '#ff5ad8',
    model: { body: 'cosmic', height: 2.35, colors: { primary: '#120a22', secondary: '#2d1650', accent: '#ff5ad8', skin: '#1e1236', glow: '#e08bff' },
      parts: [{ type: 'robe', color: 'secondary' }, { type: 'hood', color: 'primary' }, { type: 'nebula_body' }, { type: 'orbit_orbs', color: 'glow', glow: true },
        { type: 'time_staff', side: 'R', color: 'accent' }, { type: 'eyes_glow' }] },
    attack: { dmg: 1.1, range: 10, arc: 0, anim: 'cast', proj: { speed: 13, color: '#ff5ad8', size: 0.32, kind: 'orb', homing: 0.5 }, knock: 0.6, fx: 'void', sfx: 'void', element: 'void' },
    skills: [
      sk('e2bk_yagmur', 'Hiçlik Yağmuru', 'Hedef alanına gökten hiçlik parçaları yağdırır.', 10, 'rain', 3, 'cast', 'void', '#ff5ad8', 'void',
        { radius: 6, count: 12, duration: 2.5 }, tele('circle', 6, 1.2, 'target')),
      sk('e2bk_yorunge', 'Kehanet Küreleri', 'Etrafında dönen ve değdiği düşmanı yakan boşluk küreleri çağırır.', 14, 'orbit', 1.8, 'summon', 'cosmic', '#e08bff', 'magic',
        { count: 4, radius: 2.6, duration: 6 }, tele('circle', 3, 0.8, 'self')),
    ],
  },
  e2_kizil_patron: {
    id: 'e2_kizil_patron', name: 'Kızıl Patron', kind: 'elite', faction: 'kizil_cete', element: 'fire', tier: 2, role: 'commander',
    desc: 'Kürk yakalı paltosu ve kol topuyla çeteyi yöneten; zincirini döndürerek ortalığı yakıp yıkan patron.',
    base: { hp: 1650, atk: 84, def: 52, spd: 3.8 }, scale: 1, anim: 'brawler', ai: 'melee', color: '#ff2a4a',
    model: { body: 'heavy', height: 2.3, colors: { primary: '#5a0f1a', secondary: '#1a1a1f', accent: '#ffd23a', skin: '#b07a5a', glow: '#ff5a1a', hair: '#1a1a1a' },
      parts: [{ type: 'fur_collar', color: 'secondary' }, { type: 'arm_cannon', side: 'L', color: 'secondary' }, { type: 'chain', side: 'R', color: 'accent' },
        { type: 'belt', color: 'accent' }, { type: 'boots_armored', color: 'secondary' }, { type: 'goggles', color: 'glow', glow: true }, { type: 'beard', color: 'hair' }] },
    attack: { dmg: 1.25, range: 2.5, arc: 110, anim: 'smash', knock: 2.5, fx: 'fire', sfx: 'hit_heavy', element: 'fire' },
    skills: [
      sk('e2kp_girdap', 'Alevli Zincir', 'Yanan zincirini döndürerek ilerler ve çevresindekileri biçer.', 9, 'whirl', 2.5, 'spin', 'fire', '#ff5a1a', 'whoosh',
        { radius: 3.5, duration: 2.5, move: 3 }, tele('circle', 3.5, 1.0, 'self')),
      sk('e2kp_top', 'Patron Topu', 'Kol topunu doldurup önündeki hattı delip geçen dev bir alev mermisi ateşler.', 12, 'charge_shot', 3.4, 'shoot', 'fire', '#ffb02a', 'explosion',
        { charge: 1, width: 1.5, length: 16 }, tele('line', 16, 1.3, 'self', 1.5)),
    ],
  },
  e2_hurda_mekanik: {
    id: 'e2_hurda_mekanik', name: 'Hurda Mekanik', kind: 'elite', faction: 'kizil_cete', element: 'tech', tier: 3, role: 'sniper',
    desc: 'Çalıntı parçalardan kaynattığı iki bacaklı yürüyen makinesiyle sekip duran mermiler ve taretler kullanan çete mühendisi.',
    base: { hp: 1700, atk: 78, def: 60, spd: 3.0 }, scale: 1, anim: 'heavy', ai: 'ranged', keepDist: 8, color: '#ffd23a',
    model: { body: 'robot', height: 2.5, custom: 'scrap_mech', colors: { primary: '#6a5a3a', secondary: '#2a2620', accent: '#ff2a4a', skin: '#c08a68', glow: '#ffd23a' }, parts: [] },
    attack: { dmg: 1.0, range: 11, arc: 0, anim: 'shoot', proj: { speed: 24, color: '#ffd23a', size: 0.12, kind: 'bullet' }, knock: 0.5, fx: 'tech', sfx: 'shoot', element: 'tech' },
    skills: [
      sk('e2hm_seke', 'Seken Hurda', 'Duvarlardan ve hedeflerden seken metal bir disk fırlatır.', 8, 'ricochet', 2.4, 'shoot', 'tech', '#ffd23a', 'metal',
        { bounces: 4, speed: 18 }, tele('line', 14, 0.9, 'self', 1.2)),
      sk('e2hm_taret', 'Hurda Taret', 'Yanına otomatik ateş eden bir hurda taret kurar.', 18, 'summon', 1, 'summon', 'tech', '#ffd23a', 'metal',
        { count: 1, duration: 14, unit: { hp: 0.25, atk: 0.5, kind: 'turret', enemyId: 'm2_kivilcim_topcusu' } }),
    ],
  },
};

/* ------------------------------------------------------------------ v2 registry: v2 ids + b2_* bosses (enemies2.js), factions, tiers */
// Object.keys(ENEMIES) stays the v1 set (backward compatible: v1 consumers/tests expect 8 bosses and v1 SkillTypes);
// every v2 id (m2_*, e2_*, b2_*) is a NON-enumerable property, so ENEMIES[id] works everywhere.
// Enumerate everything with ALL_ENEMIES / ENEMY_IDS / enemiesOfFaction / enemiesForLevel.
export const ALL_ENEMIES = {};
export const ENEMY_IDS = [];
export const V2_ENEMY_IDS = [];
function register(id, def, v1) {
  if (!def || typeof def !== 'object') return;
  if (!def.id) def.id = id;
  if (!v1 && !Object.prototype.hasOwnProperty.call(ENEMIES, id)) Object.defineProperty(ENEMIES, id, { value: def, enumerable: false, configurable: true, writable: true });
  if (!ALL_ENEMIES[id]) { ENEMY_IDS.push(id); if (!v1) V2_ENEMY_IDS.push(id); }
  ALL_ENEMIES[id] = def;
}
for (const id of Object.keys(ENEMIES)) register(id, ENEMIES[id], true);
for (const [id, d] of Object.entries(V2_DEFS)) register(id, d, false);

// Level tiers for stage generators (tower floors, saga missions, events). An enemy with def.tier = t appears from tier t on.
export const ENEMY_TIERS = [
  { tier: 1, name: 'Sokak Tehdidi', minLevel: 1, maxLevel: 15, minions: [], elites: [], bosses: [], fresh: [] },
  { tier: 2, name: 'Organize Saldırı', minLevel: 16, maxLevel: 35, minions: [], elites: [], bosses: [], fresh: [] },
  { tier: 3, name: 'Fraksiyon Ordusu', minLevel: 36, maxLevel: 60, minions: [], elites: [], bosses: [], fresh: [] },
  { tier: 4, name: 'Seçkin Kuvvetler', minLevel: 61, maxLevel: 90, minions: [], elites: [], bosses: [], fresh: [] },
  { tier: 5, name: 'Kıyamet Cephesi', minLevel: 91, maxLevel: 999, minions: [], elites: [], bosses: [], fresh: [] },
];
// Tier: def.tier when given; b2_* bosses without one are rated by strength vs the v1 boss anchor (hp≈14000, atk≈165).
function tierOfDef(d) {
  const t = Math.round(Number(d?.tier));
  if (t >= 1 && t <= 5) return t;
  if (d?.kind !== 'boss') return 1;
  const sc = (Number(d.base?.hp) || 14000) / 14000 + (Number(d.base?.atk) || 165) / 165;
  return sc >= 2.25 ? 5 : sc >= 2.1 ? 4 : 3;
}
function rebuildTiers() {
  for (const T of ENEMY_TIERS) { T.minions.length = 0; T.elites.length = 0; T.bosses.length = 0; T.fresh.length = 0; }
  for (const id of ENEMY_IDS) {
    const d = ALL_ENEMIES[id]; if (!d) continue;
    const t = tierOfDef(d), list = d.kind === 'boss' ? 'bosses' : d.kind === 'elite' ? 'elites' : 'minions';
    for (const T of ENEMY_TIERS) if (T.tier >= t) T[list].push(id);
    ENEMY_TIERS[t - 1].fresh.push(id);
  }
}

// ---- bosses-v2 merge (enemies2.js exports ENEMIES2 + buildEnemy2). Guarded: the module may be missing, older, or still
// initialising (import cycle) — we retry lazily from every public helper.
let b2Synced = false;
function syncB2() {
  if (b2Synced) return;
  let src = null;
  try { src = B2.ENEMIES2; } catch (e) { return; } // TDZ during an import cycle → try again later
  b2Synced = true;
  if (!src || typeof src !== 'object') return;
  for (const [id, d] of Object.entries(src)) {
    if (!d || typeof d !== 'object' || (ALL_ENEMIES[id] && ALL_ENEMIES[id] !== d)) continue;
    if (!d.kind) d.kind = 'boss';
    if (!d.ai) d.ai = 'boss';
    register(id, d, false);
  }
  rebuildTiers();
}
rebuildTiers();
syncB2();
Promise.resolve().then(syncB2).catch(() => {});

/** Every enemy def (v1 + v2 + b2_*), as an array. */
export function enemyList() { syncB2(); return ENEMY_IDS.map((id) => ALL_ENEMIES[id]).filter(Boolean); }
/** Def for an id (v1, v2 or b2_*), or null. */
export function enemyDef(id) { syncB2(); return ALL_ENEMIES[id] || null; }
/** Ids of every enemy of a faction (ENEMY_FACTIONS key), optionally filtered by kind ('minion'|'elite'|'boss'). */
export function enemiesOfFaction(f, kind) {
  syncB2();
  return ENEMY_IDS.filter((id) => { const d = ALL_ENEMIES[id]; return d && d.faction === f && (!kind || d.kind === kind); });
}
/** Tier object (ENEMY_TIERS entry) for an enemy level. */
export function enemyTier(level) {
  syncB2();
  const L = Math.max(1, Number(level) || 1);
  return ENEMY_TIERS.find((T) => L >= T.minLevel && L <= T.maxLevel) || ENEMY_TIERS[ENEMY_TIERS.length - 1];
}
/** Enemy ids usable at a level: opts { kind: 'minion'|'elite'|'boss' (default 'minion'), faction?, role?, fresh?: only ids introduced at that tier }. */
export function enemiesForLevel(level, opts = {}) {
  const T = enemyTier(level), kind = opts.kind || 'minion';
  const base = opts.fresh ? T.fresh : T[kind === 'boss' ? 'bosses' : kind === 'elite' ? 'elites' : 'minions'];
  let ids = base.filter((id) => { const d = ALL_ENEMIES[id]; return d && d.kind === kind && (!opts.faction || d.faction === opts.faction) && (!opts.role || d.role === opts.role); });
  if (!ids.length && opts.faction) {
    // faction has nothing this early: use its lowest-tier members of that kind (so faction stages are never empty)
    const all = enemiesOfFaction(opts.faction, kind); let minT = 9;
    for (const id of all) minT = Math.min(minT, tierOfDef(ALL_ENEMIES[id]));
    ids = all.filter((id) => tierOfDef(ALL_ENEMIES[id]) <= Math.max(T.tier, minT));
  }
  return ids;
}

/* ------------------------------------------------------------------ geometry cache (shared, never disposed) */
// v3 graphics: build quality ('low' | 'medium' | 'high'), read once per buildEnemy() from globalThis.__NL_QUALITY ('ultra' → high).
// low = today's (or fewer) meshes/tris, medium = a few signature details + detail maps, high = full detail + shadows.
let LQ = 'high';
const readQ = () => { const q = globalThis.__NL_QUALITY; return q === 'low' || q === 'medium' ? q : 'high'; };
const HI = () => LQ === 'high', MED = () => LQ !== 'low';
const GC = new Map();
const gcache = (key, make) => { let g = GC.get(key); if (!g) { g = make(); g.userData.shared = true; GC.set(key, g); } return g; };
const SPH_SEG = { low: [10, 7], medium: [14, 10], high: [20, 14] };
const G = {
  box: () => gcache('box', () => new THREE.BoxGeometry(1, 1, 1)),
  sph: (q = 1) => { const sg = q ? SPH_SEG[LQ] : [8, 6]; return gcache('sph' + sg, () => new THREE.SphereGeometry(1, sg[0], sg[1])); },
  // small props (floating eyes, orbs ≤ 0.1 m): 12×8 on high/medium, 8×6 on low
  sphS: () => { const sg = LQ === 'low' ? [8, 6] : [12, 8]; return gcache('sph' + sg, () => new THREE.SphereGeometry(1, sg[0], sg[1])); },
  // bevelled box (rounded edges catch rim light; high only — box elsewhere)
  rbox: () => (HI() ? gcache('rbox', () => roundedBox(0.12)) : G.box()),
  // half-sphere shell (armour plates, carapace segments, hoods)
  dome: () => gcache('dome' + LQ, () => new THREE.SphereGeometry(1, HI() ? 18 : 10, HI() ? 8 : 5, 0, Math.PI * 2, 0, Math.PI / 2)),
  // flat curved blade (claws, horns, mandibles): cone squashed later by scale
  claw: () => gcache('claw', () => { const g = new THREE.ConeGeometry(1, 1, 4, 3); const P = g.attributes.position;
    for (let i = 0; i < P.count; i++) { const y = P.getY(i) + 0.5; P.setZ(i, P.getZ(i) + y * y * 0.9); } g.computeVertexNormals(); return g; }),
  cyl: (taper = 1, sides = 8) => gcache(`cyl${taper},${sides}`, () => new THREE.CylinderGeometry(taper, 1, 1, sides)),
  cone: (sides = 8) => gcache('cone' + sides, () => new THREE.ConeGeometry(1, 1, sides)),
  tor: (tube = 0.08, ts = 32) => gcache(`tor${tube},${ts}`, () => new THREE.TorusGeometry(1, tube, 6, ts)),
  ico: (d = 0) => gcache('ico' + d, () => new THREE.IcosahedronGeometry(1, d)),
  oct: () => gcache('oct', () => new THREE.OctahedronGeometry(1, 0)),
  dod: () => gcache('dod', () => new THREE.DodecahedronGeometry(1, 0)),
};
function roundedBox(r) {
  // unit box with bevelled edges: subdivided box whose vertices are pulled towards a rounded-box surface
  const g = new THREE.BoxGeometry(1, 1, 1, 3, 3, 3), P = g.attributes.position, h = 0.5 - r, v = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < P.count; i++) {
    v.fromBufferAttribute(P, i); c.set(Math.max(-h, Math.min(h, v.x)), Math.max(-h, Math.min(h, v.y)), Math.max(-h, Math.min(h, v.z)));
    const d = v.clone().sub(c); if (d.lengthSq() > 1e-9) { d.setLength(r); v.copy(c).add(d); } P.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return g;
}
// dragon wing membrane (custom fan), cached per side
function wingGeo(side) {
  return gcache('wing' + side, () => {
    const s = side; // +1 left (+X), -1 right
    const P = [[0, 0, 0], [1.2 * s, 0.5, -0.2], [2.2 * s, 0.1, -0.4], [1.9 * s, -0.3, -0.75], [1.4 * s, -0.5, -0.95], [0.15 * s, -0.25, -0.85]];
    const tris = [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]];
    const pos = [];
    for (const t of tris) for (const i of t) pos.push(...P[i]);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  });
}

/* ------------------------------------------------------------------ per-rig material kit */
function makeKit() {
  const materials = [], glowMats = [], cache = new Map();
  function mat(color, o = {}) {
    const key = color + '|' + JSON.stringify(o);
    let m = cache.get(key);
    if (m) return m;
    const opacity = o.opacity ?? 1;
    m = new THREE.MeshStandardMaterial({
      color, metalness: o.metal ?? 0.3, roughness: o.rough ?? 0.6, flatShading: !!o.flat,
      transparent: opacity < 1, opacity, depthWrite: opacity >= 1,
      side: o.double ? THREE.DoubleSide : THREE.FrontSide,
      emissive: o.glow ? color : (o.emissive || '#000000'), emissiveIntensity: o.glow ? (o.ei ?? 1.6) : (o.ei ?? 1),
    });
    // detail maps (medium/high): grey detail × colour, normal + roughness variation; shared cached textures, no extra draws
    if (o.tex && LQ !== 'low' && !o.glow) {
      try { const maps = TX.getMaps(o.tex, { quality: LQ }); if (maps) TX.applyMaps(m, maps, { normalScale: o.ns ?? maps.normalScale }); } catch (e) { /* plain */ }
    }
    if (o.glow) m.toneMapped = o.toneMapped ?? true;
    m.userData.baseEm = m.emissive.clone(); m.userData.baseEI = m.emissiveIntensity; m.userData.glow = !!o.glow;
    cache.set(key, m); materials.push(m); if (o.glow) glowMats.push(m);
    return m;
  }
  function tint(hex) {
    for (const m of materials) {
      if (hex == null) { m.emissive.copy(m.userData.baseEm); m.emissiveIntensity = m.userData.baseEI; }
      else { m.emissive.set(hex); m.emissiveIntensity = Math.max(0.9, m.userData.glow ? m.userData.baseEI : 0.9); }
    }
  }
  const geos = []; // geometries owned by this rig (static-mesh merges); everything else is shared
  const dispose = () => { for (const m of materials) m.dispose(); for (const g of geos) g.dispose(); geos.length = 0; };
  return { materials, glowMats, mat, tint, dispose, geos };
}

/* ------------------------------------------------------------------ mesh helpers */
const _up = new THREE.Vector3(0, 1, 0);
function M(parent, geo, mat, p = [0, 0, 0], s = [1, 1, 1], r = null) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(p[0], p[1], p[2]);
  if (typeof s === 'number') m.scale.setScalar(s); else m.scale.set(s[0], s[1], s[2]);
  if (r) m.rotation.set(r[0], r[1], r[2]);
  parent.add(m);
  return m;
}
// cylinder segment from a to b (parent-local), radius r at a, r*taper at b
function seg(parent, a, b, r, mat, taper = 1, sides = 7) {
  const A = new THREE.Vector3(a[0], a[1], a[2]), B = new THREE.Vector3(b[0], b[1], b[2]);
  const d = B.clone().sub(A); const len = d.length() || 0.001;
  const m = new THREE.Mesh(G.cyl(taper, sides), mat);
  m.scale.set(r, len, r);
  m.position.copy(A).addScaledVector(d, 0.5);
  m.quaternion.setFromUnitVectors(_up, d.normalize());
  parent.add(m);
  return m;
}
// mark a mesh that an updater moves/scales on its own (kept out of static merging)
const dyn = (m) => { m.userData.dyn = 1; return m; };
// Merge sibling meshes that share a material and never move relative to their parent into one mesh per (node, material):
// a custom enemy drops from ~30-90 draw calls to ~10-35 with identical triangles and look. Animated pivots keep working
// (their children merge under them); meshes flagged dyn() or with children are left alone.
const _mm = new THREE.Matrix4();
function mergeStatic(root, kit, only) {
  const nodes = [];
  root.traverse((o) => { if (o.children.length > 1 && (!only || only(o))) nodes.push(o); });
  for (const n of nodes) {
    const groups = new Map();
    for (const ch of n.children) {
      if (!ch.isMesh || ch.isSkinnedMesh || ch.isInstancedMesh || ch.userData.dyn || ch.children.length || Array.isArray(ch.material)) continue;
      ch.updateMatrix(); if (ch.matrix.determinant() <= 0) continue;
      const g = ch.geometry, key = ch.material.uuid + '|' + (g.index ? 'i' : 'n') + '|' + Object.keys(g.attributes).sort().join(',');
      let l = groups.get(key); if (!l) groups.set(key, (l = [])); l.push(ch);
    }
    for (const list of groups.values()) {
      if (list.length < 2) continue;
      const geos = list.map((m) => m.geometry.clone().applyMatrix4(_mm.copy(m.matrix)));
      let merged = null; try { merged = mergeGeometries(geos, false); } catch (e) { merged = null; }
      for (const g of geos) g.dispose();
      if (!merged) continue;
      const mm = new THREE.Mesh(merged, list[0].material); mm.name = list[0].name || 'merged'; mm.userData.merged = true;
      n.add(mm); for (const m of list) n.remove(m); kit.geos.push(merged);
    }
  }
}
function piv(parent, name, p = [0, 0, 0]) { const o = new THREE.Object3D(); o.name = name; o.position.set(p[0], p[1], p[2]); parent.add(o); return o; }
const BONE_NAMES = ['hips', 'spine', 'chest', 'neck', 'head', 'shL', 'shR', 'armL', 'armR', 'elL', 'elR', 'handL', 'handR', 'legL', 'legR', 'knL', 'knR', 'footL', 'footR'];
// Standard skeleton tree, same pivot convention as humanoid.js: arm/leg pivots sit under a mirror node (scale.z=-1) so a
// positive X rotation swings the limb FORWARD (+Z); elbows/knees mirror back (scale.z=-1). pos: { name: [x,y,z] } offsets
// given in the normal (world-oriented) frame — z is flipped here where the parent frame is mirrored.
// Returns { b: bones, v: visual frames } — attach meshes for the upper arm / thigh to v.armL/v.legL (normal frame).
// Left side = +X (character faces +Z).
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
const mirror = (s, p) => [s === 'L' ? p[0] : -p[0], p[1], p[2]];

/* ------------------------------------------------------------------ fallback humanoid builder */
const BODY = {
  slim: { w: 0.85, d: 0.9, l: 0.85 }, athletic: { w: 1, d: 1, l: 1 }, heavy: { w: 1.3, d: 1.25, l: 1.2 }, brute: { w: 1.5, d: 1.3, l: 1.45 },
  giant: { w: 1.25, d: 1.15, l: 1.25 }, cosmic: { w: 1, d: 1, l: 1 }, beast: { w: 1.2, d: 1.1, l: 1.15 }, robot: { w: 1.15, d: 1.05, l: 1.1, boxy: true },
};
const warned = new Set();
function buildSimpleHumanoid(spec, kit) {
  const H = spec.height || 1.8, s = H / 1.8, B = BODY[spec.body] || BODY.athletic, w = B.w, dd = B.d, l = B.l;
  const C = spec.colors || {};
  const col = (c, def = 'primary') => { c = c || def; return c[0] === '#' ? c : (C[c] || C.primary || '#888888'); };
  const metal = spec.body === 'robot' ? 0.75 : 0.25;
  const mP = kit.mat(col('primary'), { metal, rough: 0.5 }), mS = kit.mat(col('secondary'), { metal, rough: 0.55 });
  const mSkin = kit.mat(col('skin'), { metal: spec.body === 'robot' ? 0.7 : 0.05, rough: 0.7 }), mG = kit.mat(col('glow'), { glow: true });
  const mA = kit.mat(col('accent'), { metal: 0.6, rough: 0.4 });
  const root = new THREE.Group();
  const hipY = 0.92 * s, thigh = 0.44 * s, shin = 0.42 * s;
  const { b: bones, v } = skeleton(root, {
    hips: [0, hipY, 0], spine: [0, 0.08 * s, 0], chest: [0, 0.24 * s, 0], neck: [0, 0.3 * s, 0], head: [0, 0.07 * s, 0],
    shL: [0.24 * w * s, 0.24 * s, 0], elL: [0, -0.3 * s, 0], handL: [0, -0.27 * s, 0],
    legL: [0.1 * w * s, -0.02 * s, 0], knL: [0, -thigh, 0], footL: [0, -shin + 0.04 * s, 0],
    shR: [-0.24 * w * s, 0.24 * s, 0], elR: [0, -0.3 * s, 0], handR: [0, -0.27 * s, 0],
    legR: [-0.1 * w * s, -0.02 * s, 0], knR: [0, -thigh, 0], footR: [0, -shin + 0.04 * s, 0],
    weaponR: [0, -0.07 * s, 0.02 * s], weaponL: [0, -0.07 * s, 0.02 * s],
  });
  const sphOrBox = B.boxy ? G.box() : G.sph();
  const k = B.boxy ? 2 : 1; // box is unit 1 wide, sphere radius 1 → 2 wide
  M(bones.hips, sphOrBox, mS, [0, 0, 0], [0.17 * w * s * k, 0.1 * s * k, 0.12 * dd * s * k]);
  M(bones.spine, sphOrBox, mP, [0, 0.12 * s, 0], [0.15 * w * s * k, 0.13 * s * k, 0.11 * dd * s * k]);
  M(bones.chest, sphOrBox, mP, [0, 0.15 * s, 0], [0.22 * w * s * k, 0.17 * s * k, 0.14 * dd * s * k]);
  seg(bones.neck, [0, -0.04 * s, 0], [0, 0.08 * s, 0], 0.05 * s * l, mSkin);
  const hr = 0.11 * s;
  M(bones.head, B.boxy ? G.box() : G.sph(), mSkin, [0, 0.1 * s, 0], B.boxy ? [hr * 1.7, hr * 1.8, hr * 1.8] : [hr * 0.92, hr, hr * 0.98]);
  const headC = [0, 0.1 * s, 0];
  for (const sd of ['L', 'R']) {
    const x = sd === 'L' ? 1 : -1;
    M(bones['sh' + sd], G.sph(0), mP, [0, 0, 0], 0.07 * s * l);
    seg(v['arm' + sd], [0, 0, 0], [0, -0.3 * s, 0], 0.055 * s * l, mP, 0.85);
    M(bones['el' + sd], G.sph(0), mP, [0, 0, 0], 0.047 * s * l);
    seg(bones['el' + sd], [0, 0, 0], [0, -0.27 * s, 0], 0.048 * s * l, mSkin, 0.85);
    M(bones['hand' + sd], G.sph(0), mSkin, [0, -0.04 * s, 0], [0.045 * s * l, 0.055 * s * l, 0.04 * s * l]);
    seg(v['leg' + sd], [0, 0, 0], [0, -thigh, 0], 0.075 * s * l, mS, 0.8);
    M(bones['kn' + sd], G.sph(0), mS, [0, 0, 0], 0.062 * s * l);
    seg(bones['kn' + sd], [0, 0, 0], [0, -shin + 0.04 * s, 0], 0.06 * s * l, mS, 0.8);
    M(bones['foot' + sd], G.box(), mA, [0, -0.0 * s, 0.05 * s], [0.1 * s * l, 0.08 * s, 0.24 * s]);
    void x;
  }
  const rig = { root, bones, height: H, radius: 0.32 * w * s + 0.08, headY: hipY + (0.08 + 0.24 + 0.3 + 0.07 + 0.1) * s + hr, updaters: [] };
  const ctx = { rig, v, kit, s, w, dd, l, hr, headC, col, mP, mS, mA, mG, mSkin };
  for (const part of spec.parts || []) {
    try { fallbackPart(ctx, part); } catch (e) { if (typeof console !== 'undefined') console.warn('[enemies] part failed', part.type, e); }
  }
  return rig;
}
// Small built-in part library for the fallback humanoid (subset of parts.js types; others are skipped).
function fallbackPart(c, part) {
  const { rig, kit, s, w, hr, headC, col } = c, b = rig.bones, v = c.v, z = part.size || 1;
  const pm = part.glow ? kit.mat(col(part.color, 'glow'), { glow: true }) : kit.mat(col(part.color, 'secondary'), { metal: 0.5, rough: 0.45 });
  const sides = part.side === 'both' ? ['L', 'R'] : part.side === 'L' ? ['L'] : part.side === 'R' ? ['R'] : null;
  const both = (fn) => ['L', 'R'].forEach(fn);
  const hx = headC[0], hy = headC[1], hz = headC[2];
  const wpn = (sd) => b[sd === 'L' ? 'weaponL' : 'weaponR'];
  const held = (fn) => (sides || ['R']).forEach((sd) => fn(wpn(sd), sd));
  switch (part.type) {
    case 'helmet_full': M(b.head, G.sph(), pm, [hx, hy + 0.01 * s, hz], [hr * 1.1, hr * 1.12, hr * 1.1]);
      M(b.head, G.box(), c.mG, [hx, hy + 0.01 * s, hz + hr * 1.02], [hr * 1.3, hr * 0.18, hr * 0.12]); break;
    case 'helmet_visor': case 'helmet_samurai': case 'helmet_wolf':
      M(b.head, G.sph(), pm, [hx, hy + 0.03 * s, hz - 0.01 * s], [hr * 1.08, hr * 1.0, hr * 1.08]);
      M(b.head, G.box(), c.mG, [hx, hy + 0.01 * s, hz + hr * 0.95], [hr * 1.5, hr * 0.32, hr * 0.15]);
      if (part.type !== 'helmet_visor') M(b.head, G.cone(4), pm, [hx, hy + hr * 1.2, hz], [hr * 0.25, hr * 0.9, hr * 0.6]); break;
    case 'hood': M(b.head, G.sph(), pm, [hx, hy + 0.015 * s, hz - 0.02 * s], [hr * 1.18, hr * 1.2, hr * 1.18]);
      M(b.head, G.cone(8), pm, [hx, hy + hr * 0.9, hz - hr * 0.5], [hr * 0.7, hr * 1.0, hr * 0.7], [-0.6, 0, 0]); break;
    case 'crown': for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.45; M(b.head, G.cone(4), pm, [hx + Math.sin(a) * hr * 0.85, hy + hr * 1.05, hz + Math.cos(a) * hr * 0.6], [hr * 0.14 * z, hr * 0.7 * z, hr * 0.14 * z]); }
      M(b.head, G.tor(0.12), pm, [hx, hy + hr * 0.8, hz], [hr * 0.95, hr * 0.95, hr * 0.95], [Math.PI / 2, 0, 0]); break;
    case 'horns': both((sd) => { const x = sd === 'L' ? 1 : -1; const h = M(b.head, G.cone(6), pm, [hx + x * hr * 0.7, hy + hr * 0.95, hz], [hr * 0.18 * z, hr * 1.1 * z, hr * 0.18 * z]); h.rotation.z = -x * 0.55; h.rotation.x = -0.35; }); break;
    case 'halo': M(b.head, G.tor(0.06), pm, [hx, hy + hr * 1.6, hz - hr * 0.2], [hr, hr, hr], [Math.PI / 2, 0, 0]); break;
    case 'clock_halo': {
      const g = piv(b.head, 'clockHalo', [hx, hy, hz - hr * 1.4]);
      M(g, G.tor(0.05), kit.mat(col(part.color, 'glow'), { glow: true }), [0, 0, 0], hr * 2.1 * z);
      const hand = M(g, G.box(), pm, [0, hr * 0.6 * z, 0], [hr * 0.08, hr * 1.2 * z, hr * 0.05]);
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; M(g, G.box(), pm, [Math.cos(a) * hr * 1.9 * z, Math.sin(a) * hr * 1.9 * z, 0], [hr * 0.1, hr * 0.1, hr * 0.05]); }
      rig.updaters.push((dt) => { g.rotation.z += dt * 0.6; hand.rotation.z -= dt * 2; });
      break; }
    case 'antenna': both((sd) => seg(b.head, [hx + (sd === 'L' ? 1 : -1) * hr * 0.6, hy + hr * 0.6, hz], [hx + (sd === 'L' ? 1 : -1) * hr * 0.9, hy + hr * 2, hz - hr * 0.3], hr * 0.05, pm)); break;
    case 'eyes_glow': both((sd) => M(b.head, G.sph(0), c.mG, [hx + (sd === 'L' ? 1 : -1) * hr * 0.38, hy + hr * 0.12, hz + hr * 0.88], [hr * 0.17, hr * 0.1, hr * 0.08])); break;
    case 'goggles': both((sd) => M(b.head, G.cyl(1, 10), pm, [hx + (sd === 'L' ? 1 : -1) * hr * 0.4, hy + hr * 0.15, hz + hr * 0.9], [hr * 0.28, hr * 0.2, hr * 0.28], [Math.PI / 2, 0, 0]));
      M(b.head, G.tor(0.12), c.mS, [hx, hy + hr * 0.15, hz], [hr * 1.02, hr * 1.02, hr * 1.02], [Math.PI / 2, 0, 0]); break;
    case 'beard': M(b.head, G.cone(8), pm, [hx, hy - hr * 0.75, hz + hr * 0.55], [hr * 0.65, hr * 1.1, hr * 0.4], [Math.PI, 0, 0]); break;
    case 'crystal_head': for (let i = 0; i < 4; i++) M(b.head, G.oct(), pm, [hx + (i - 1.5) * hr * 0.45, hy + hr * (1.0 + (i % 2) * 0.3), hz - hr * 0.2], [hr * 0.22, hr * 0.7, hr * 0.22], [0, 0, (i - 1.5) * 0.3]); break;
    case 'flame_head': for (let i = 0; i < 5; i++) M(b.head, G.cone(6), kit.mat(col(part.color, 'glow'), { glow: true }), [hx + (i - 2) * hr * 0.35, hy + hr * 1.1, hz - hr * 0.2], [hr * 0.3, hr * (1.2 + (i % 2) * 0.5), hr * 0.3]); break;
    case 'chest_plate': M(b.chest, G.box(), pm, [0, 0.16 * s, 0.1 * s], [0.4 * w * s, 0.26 * s, 0.1 * s]); break;
    case 'chest_gem': M(b.chest, G.oct(), kit.mat(col(part.color, 'glow'), { glow: true }), [0, 0.17 * s, 0.15 * s], 0.055 * s * z); break;
    case 'shoulder_pads': both((sd) => M(b['sh' + sd], G.sph(), pm, [0, 0.04 * s, 0], [0.11 * s * z, 0.08 * s * z, 0.11 * s * z])); break;
    case 'shoulder_spikes': both((sd) => { const x = sd === 'L' ? 1 : -1; M(b['sh' + sd], G.sph(), pm, [0, 0.03 * s, 0], [0.1 * s * z, 0.08 * s * z, 0.1 * s * z]);
      for (let i = 0; i < 3; i++) { const sp = M(b['sh' + sd], G.cone(5), pm, [x * 0.03 * s, 0.09 * s, (i - 1) * 0.06 * s], [0.03 * s * z, 0.16 * s * z, 0.03 * s * z]); sp.rotation.z = -x * 0.5; } }); break;
    case 'shoulder_rockets': both((sd) => { const x = sd === 'L' ? 1 : -1; const pod = piv(b.chest, 'rockets' + sd, [x * 0.2 * w * s, 0.36 * s, -0.08 * s]);
      M(pod, G.box(), pm, [0, 0, 0], [0.12 * s, 0.1 * s, 0.2 * s]); for (let i = 0; i < 2; i++) M(pod, G.cyl(1, 6), c.mG, [(i - 0.5) * 0.05 * s, 0, 0.1 * s], [0.02 * s, 0.02 * s, 0.02 * s], [Math.PI / 2, 0, 0]); }); break;
    case 'cape': case 'cape_holo': case 'wing_cape': {
      const cp = piv(b.chest, 'cape', [0, 0.3 * s, -0.13 * s]);
      M(cp, G.box(), kit.mat(col(part.color, 'secondary'), { rough: 0.8, double: true }), [0, -0.42 * s, -0.04 * s], [0.42 * w * s, 0.85 * s, 0.02 * s], [0.08, 0, 0]);
      rig.updaters.push((dt, t) => { cp.rotation.x = -0.05 - Math.abs(Math.sin(t * 1.3)) * 0.12; }); break; }
    case 'belt': M(b.hips, G.cyl(1, 12), pm, [0, 0.05 * s, 0], [0.18 * w * s, 0.05 * s, 0.13 * s]); break;
    case 'backpack': case 'jetpack': M(b.chest, G.box(), pm, [0, 0.14 * s, -0.17 * s], [0.26 * w * s, 0.3 * s, 0.12 * s]);
      if (part.type === 'jetpack') both((sd) => M(b.chest, G.cone(8), c.mG, [(sd === 'L' ? 1 : -1) * 0.07 * s, -0.05 * s, -0.2 * s], [0.04 * s, 0.1 * s, 0.04 * s], [Math.PI, 0, 0])); break;
    case 'tail': { let p = b.hips; const segs = []; for (let i = 0; i < 4; i++) { const n = piv(p, 'tail' + i, i ? [0, -0.02 * s, -0.17 * s] : [0, 0, -0.1 * s]); seg(n, [0, 0, 0], [0, -0.02 * s, -0.17 * s], (0.05 - i * 0.01) * s, pm, 0.8); segs.push(n); p = n; }
      rig.updaters.push((dt, t) => segs.forEach((n, i) => { n.rotation.y = Math.sin(t * 2 - i * 0.7) * 0.25; n.rotation.x = 0.12; })); break; }
    case 'fur_collar': M(b.chest, G.tor(0.45, 12), pm, [0, 0.3 * s, 0], [0.16 * w * s, 0.16 * w * s, 0.16 * s], [Math.PI / 2, 0, 0]); break;
    case 'spine_crystals': for (let i = 0; i < 4; i++) M(b.chest, G.oct(), pm, [0, (0.3 - i * 0.08) * s, -0.16 * s], [0.04 * s, 0.13 * s * (1 - i * 0.15), 0.04 * s], [-0.7, 0, 0]); break;
    case 'robe': case 'lab_coat': M(b.hips, G.cyl(0.7, 10), pm, [0, -0.3 * s, 0], [0.24 * w * s, 0.7 * s, 0.2 * s]); break;
    case 'samurai_armor': M(b.hips, G.cyl(0.8, 8), pm, [0, -0.12 * s, 0], [0.22 * w * s, 0.26 * s, 0.17 * s]); break;
    case 'gauntlets': case 'boxing_gloves': case 'bracers': (sides || ['L', 'R']).forEach((sd) => { if (part.type === 'bracers') seg(b['el' + sd], [0, -0.06 * s, 0], [0, -0.22 * s, 0], 0.058 * s, pm);
      else M(b['hand' + sd], G.sph(0), pm, [0, -0.04 * s, 0], 0.07 * s * z * (part.type === 'boxing_gloves' ? 1.3 : 1)); }); break;
    case 'arm_cannon': (sides || ['R']).forEach((sd) => { seg(b['el' + sd], [0, -0.05 * s, 0], [0, -0.33 * s, 0.02 * s], 0.075 * s * z, pm, 0.8);
      M(b['el' + sd], G.cyl(1, 8), c.mG, [0, -0.34 * s, 0.02 * s], [0.045 * s, 0.02 * s, 0.045 * s]); }); break;
    case 'boots_armored': case 'greaves': case 'jet_boots': both((sd) => seg(b['kn' + sd], [0, -0.05 * s, 0], [0, -0.36 * s, 0], 0.07 * s, pm, 1.05)); break;
    case 'knee_spikes': both((sd) => M(b['kn' + sd], G.cone(5), pm, [0, 0, 0.06 * s], [0.03 * s, 0.1 * s, 0.03 * s], [Math.PI / 2, 0, 0])); break;
    // ---- held weapons (blade points forward, +Z)
    case 'sword': case 'katana': case 'void_sword': case 'greatsword': held((wp) => {
      const L = (part.type === 'greatsword' ? 1.2 : 0.8) * s * z, W = (part.type === 'greatsword' ? 0.09 : 0.05) * s;
      M(wp, G.box(), c.mS, [0, 0, 0], [0.03 * s, 0.03 * s, 0.14 * s]);
      M(wp, G.box(), c.mA, [0, 0, 0.08 * s], [W * 2.4, 0.02 * s, 0.025 * s]);
      M(wp, G.box(), part.type === 'void_sword' ? kit.mat(col(part.color, 'glow'), { glow: true }) : pm, [0, 0, 0.1 * s + L / 2], [W, 0.015 * s, L]); }); break;
    case 'axe': held((wp) => { seg(wp, [0, 0, -0.1 * s], [0, 0, 0.55 * s * z], 0.02 * s, c.mS); M(wp, G.box(), pm, [0, 0.07 * s, 0.48 * s * z], [0.02 * s, 0.18 * s, 0.16 * s]); }); break;
    case 'spear': case 'glaive': case 'banner_spear': held((wp) => { seg(wp, [0, 0, -0.6 * s], [0, 0, 0.9 * s * z], 0.018 * s, c.mS); M(wp, G.cone(4), pm, [0, 0, 0.98 * s * z], [0.04 * s, 0.2 * s, 0.015 * s], [Math.PI / 2, 0, 0]); }); break;
    case 'staff': case 'time_staff': held((wp) => { seg(wp, [0, -0.7 * s, 0.05 * s], [0, 0.75 * s * z, 0.05 * s], 0.02 * s, pm);
      const top = M(wp, part.type === 'time_staff' ? G.tor(0.12) : G.ico(0), c.mG, [0, 0.82 * s * z, 0.05 * s], 0.07 * s);
      rig.updaters.push((dt) => { top.rotation.y += dt * 2; }); }); break;
    case 'scythe': held((wp) => { seg(wp, [0, -0.8 * s, 0.05 * s], [0, 0.85 * s * z, 0.05 * s], 0.022 * s, c.mS);
      const bl = M(wp, G.box(), pm, [0, 0.8 * s * z, 0.32 * s], [0.015 * s, 0.09 * s, 0.55 * s]); bl.rotation.x = 0.35; }); break;
    case 'rifle': case 'pistol': held((wp) => { const L = part.type === 'rifle' ? 0.7 : 0.25; M(wp, G.box(), pm, [0, 0.03 * s, L * 0.35 * s], [0.05 * s, 0.07 * s, L * s]);
      M(wp, G.cyl(1, 6), c.mG, [0, 0.04 * s, L * 0.85 * s], [0.015 * s, 0.03 * s, 0.015 * s], [Math.PI / 2, 0, 0]); }); break;
    case 'batons': case 'daggers': case 'whip': case 'chain': case 'yoyo': held((wp) => M(wp, G.box(), pm, [0, 0, 0.18 * s], [0.03 * s, 0.03 * s, 0.38 * s])); break;
    case 'orb': case 'book': held((wp) => M(wp, G.ico(1), c.mG, [0, 0.05 * s, 0.08 * s], 0.08 * s)); break;
    case 'bow': case 'disc_shield': held((wp) => M(wp, G.tor(0.06), pm, [0, 0, 0.05 * s], 0.25 * s)); break;
    // ---- fx
    case 'glow_lines': M(b.chest, G.box(), c.mG, [0, 0.16 * s, 0.145 * s], [0.02 * s, 0.24 * s, 0.01 * s]); both((sd) => seg(v['arm' + sd], [0, -0.03 * s, 0.05 * s], [0, -0.28 * s, 0.045 * s], 0.008 * s, c.mG)); break;
    case 'lava_cracks': { const lm = kit.mat(col(part.color, 'glow'), { glow: true }); for (let i = 0; i < 5; i++) M(b.chest, G.box(), lm, [(i - 2) * 0.07 * w * s, (0.08 + (i % 3) * 0.06) * s, 0.14 * s], [0.012 * s, 0.12 * s, 0.01 * s], [0, 0, (i - 2) * 0.4]);
      both((sd) => seg(v['arm' + sd], [0, -0.05 * s, 0.05 * s], [0, -0.27 * s, 0.04 * s], 0.01 * s, lm)); both((sd) => seg(v['leg' + sd], [0, -0.05 * s, 0.07 * s], [0, -0.4 * s, 0.05 * s], 0.012 * s, lm)); break; }
    case 'aura': { const ring = M(rig.root, G.tor(0.04), kit.mat(col(part.color, 'glow'), { glow: true, opacity: 0.6 }), [0, 0.05, 0], [0.6 * w * s, 0.6 * w * s, 0.6 * w * s], [Math.PI / 2, 0, 0]);
      rig.updaters.push((dt, t) => { const k2 = 0.6 * w * s * (1 + Math.sin(t * 3) * 0.08); ring.scale.set(k2, k2, k2); }); break; }
    case 'runes_orbit': case 'orbit_orbs': case 'crystal_shards': case 'plates_orbit': case 'stars_sparkle': case 'electric_arcs': {
      const g = piv(b.chest, 'orbit', [0, 0.1 * s, 0]); const n = 5; const gm = part.type === 'crystal_shards' ? kit.mat(col(part.color, 'accent'), { glow: true, ei: 0.9 }) : kit.mat(col(part.color, 'glow'), { glow: true });
      for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; M(g, part.type === 'runes_orbit' ? G.box() : G.oct(), gm, [Math.cos(a) * 0.45 * s, Math.sin(i * 1.7) * 0.1 * s, Math.sin(a) * 0.45 * s], part.type === 'runes_orbit' ? [0.06 * s, 0.08 * s, 0.01 * s] : 0.04 * s); }
      rig.updaters.push((dt) => { g.rotation.y += dt * 1.4; }); break; }
    default:
      if (!warned.has(part.type)) { warned.add(part.type); if (typeof console !== 'undefined') console.warn('[enemies] fallback skips part', part.type); }
  }
}

/* ------------------------------------------------------------------ custom (non-humanoid) builders */
// Each returns { root, bones, height, radius, headY, updaters } in native units (def.scale applied later).
function buildInsect(spec, kit) {
  const C = spec.colors, root = new THREE.Group(), up = [];
  const shell = kit.mat(C.primary, { metal: 0.4, rough: 0.35, tex: 'scales', ns: 0.3 }), shell2 = kit.mat(C.secondary, { metal: 0.3, rough: 0.45, tex: 'scales', ns: 0.3 });
  const legM = kit.mat(C.skin, { metal: 0.2, rough: 0.6, tex: 'leather' }), glow = kit.mat(C.glow, { glow: true }), acc = kit.mat(C.accent, { metal: 0.3, rough: 0.4 });
  const { b, v } = skeleton(root, {
    hips: [0, 0.55, -0.15], spine: [0, 0.02, 0.12], chest: [0, 0, 0.2], neck: [0, 0.02, 0.18], head: [0, 0, 0.08],
    shL: [0.18, -0.02, 0.06], elL: [0.28, 0.12, 0.12], handL: [0.06, -0.6, 0.08],
    shR: [-0.18, -0.02, 0.06], elR: [-0.28, 0.12, 0.12], handR: [-0.06, -0.6, 0.08],
    legL: [0.18, -0.02, -0.05], knL: [0.3, 0.1, -0.1], footL: [0.08, -0.6, -0.05],
    legR: [-0.18, -0.02, -0.05], knR: [-0.3, 0.1, -0.1], footR: [-0.08, -0.6, -0.05],
  });
  M(b.hips, G.sph(), shell, [0, 0.05, -0.32], [0.32, 0.25, 0.42]);
  M(b.hips, G.sph(), shell2, [0, 0.16, -0.32], [0.26, 0.15, 0.36]);
  for (let i = 0; i < 3; i++) M(b.hips, G.sph(0), glow, [(i - 1) * 0.12, 0.27, -0.25 - (i % 2) * 0.12], 0.04);
  M(b.spine, G.sph(), shell2, [0, 0, 0.05], [0.24, 0.19, 0.22]);
  M(b.chest, G.sph(), shell, [0, 0.02, 0.04], [0.22, 0.17, 0.18]);
  M(b.chest, G.cone(5), acc, [0, 0.18, -0.02], [0.05, 0.16, 0.05], [-0.5, 0, 0]);
  M(b.head, G.sph(), shell2, [0, 0, 0.08], [0.16, 0.13, 0.17]);
  if (MED()) { // overlapping chitin plates along the abdomen (one merged mesh)
    for (let i = 0; i < 4; i++) { const z = -0.08 - i * 0.14; M(b.hips, G.dome(), shell, [0, 0.2 + (i === 1 || i === 2 ? 0.03 : 0), z], [0.27 - Math.abs(i - 1.5) * 0.04, 0.1, 0.12], [-0.25, 0, 0]); }
    M(b.head, G.dome(), shell, [0, 0.05, 0.06], [0.17, 0.09, 0.15], [0.35, 0, 0]);
  }
  if (HI()) {
    for (let i = 0; i < 4; i++) M(i < 2 ? b.chest : b.spine, G.claw(), acc, [0, 0.17 - (i % 2) * 0.02, -0.04 + (i % 2) * 0.1], [0.02, 0.12 - i * 0.015, 0.02], [-0.6, 0, 0]);
    for (const x of [-1, 1]) { M(b.head, G.claw(), acc, [x * 0.07, -0.07, 0.2], [0.022, 0.17, 0.03], [Math.PI / 2, -x * Math.PI / 2, 0]);
      for (let i = 0; i < 2; i++) M(b.head, G.sph(0), glow, [x * (0.05 + i * 0.05), 0.1 - i * 0.02, 0.16 - i * 0.04], 0.02); }
  }
  for (const sd of ['L', 'R']) {
    const x = sd === 'L' ? 1 : -1;
    M(b.head, G.sph(0), glow, [x * 0.085, 0.05, 0.18], 0.045);
    M(b.head, G.cone(5), acc, [x * 0.06, -0.06, 0.25], [0.03, 0.14, 0.03], [Math.PI / 2 - 0.2, x * 0.4, 0]);
    seg(b.head, [x * 0.05, 0.1, 0.15], [x * 0.16, 0.32, 0.32], 0.012, legM);
    // front leg (arm bones)
    M(b['sh' + sd], G.sph(0), shell2, [0, 0, 0], 0.07);
    seg(v['arm' + sd], [0, 0, 0], [x * 0.28, 0.12, 0.12], 0.05, legM, 0.8);
    M(b['el' + sd], G.sph(0), acc, [0, 0, 0], 0.05);
    seg(b['el' + sd], [0, 0, 0], [x * 0.06, -0.6, 0.08], 0.04, legM, 0.4);
    M(b['hand' + sd], G.cone(5), acc, [0, 0.0, 0.0], [0.03, 0.08, 0.03], [Math.PI, 0, 0]);
    // hind leg
    seg(v['leg' + sd], [0, 0, 0], [x * 0.3, 0.1, -0.1], 0.055, legM, 0.8);
    M(b['kn' + sd], G.sph(0), acc, [0, 0, 0], 0.05);
    seg(b['kn' + sd], [0, 0, 0], [x * 0.08, -0.6, -0.05], 0.042, legM, 0.4);
    M(b['foot' + sd], G.cone(5), acc, [0, 0, 0], [0.03, 0.08, 0.03], [Math.PI, 0, 0]);
    if (HI()) { M(b['el' + sd], G.claw(), acc, [x * 0.02, 0.04, 0], [0.016, 0.1, 0.016], [0, 0, -x * 0.6]); M(b['kn' + sd], G.claw(), acc, [x * 0.02, 0.04, 0], [0.016, 0.1, 0.016], [0, 0, -x * 0.6]); }
  }
  return { root, bones: b, height: 0.95, radius: 0.55, headY: 0.78, updaters: up };
}

function buildDrone(spec, kit) {
  const C = spec.colors, root = new THREE.Group(), up = [];
  const hull = kit.mat(C.primary, { metal: 0.8, rough: 0.3, tex: 'metalPanel' }), dark = kit.mat(C.secondary, { metal: 0.6, rough: 0.5, tex: 'carbon' });
  const acc = kit.mat(C.accent, { metal: 0.5, rough: 0.4 }), core = kit.mat(C.glow, { glow: true, ei: 2 }), eye = kit.mat('#ffe0a0', { glow: true, ei: 2.2 });
  const { b, v } = skeleton(root, {
    hips: [0, 1.4, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0.02, 0.22], head: [0, 0, 0.06],
    shL: [0.2, 0.02, 0.12], elL: [0.32, 0.06, 0.2], handL: [0, 0.05, 0], shR: [-0.2, 0.02, 0.12], elR: [-0.32, 0.06, 0.2], handR: [0, 0.05, 0],
    legL: [0.2, 0.02, -0.14], knL: [0.32, 0.06, -0.2], footL: [0, 0.05, 0], legR: [-0.2, 0.02, -0.14], knR: [-0.32, 0.06, -0.2], footR: [0, 0.05, 0],
  });
  M(b.chest, G.sph(), hull, [0, 0, 0], [0.3, 0.24, 0.34]);
  M(b.chest, G.tor(0.14, 24), acc, [0, 0, 0], [0.31, 0.31, 0.31], [Math.PI / 2, 0, 0]);
  M(b.chest, G.box(), dark, [0, 0.2, -0.05], [0.18, 0.06, 0.22]);
  const coreM = dyn(M(b.hips, G.sph(), core, [0, -0.2, 0], [0.13, 0.13, 0.13]));
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; M(b.hips, G.cone(4), dark, [Math.cos(a) * 0.12, -0.3, Math.sin(a) * 0.12], [0.03, 0.1, 0.03], [Math.PI, 0, 0]); }
  M(b.head, G.cyl(1, 12), dark, [0, 0, 0.02], [0.11, 0.06, 0.11], [Math.PI / 2, 0, 0]);
  M(b.head, G.sph(), eye, [0, 0, 0.05], [0.08, 0.08, 0.05]);
  if (HI()) {
    // hazard stripes, warhead nose cone, armoured eye hood, antennae, warhead fins
    for (let i = 0; i < 5; i++) M(b.chest, G.box(), i % 2 ? dark : acc, [(i - 2) * 0.05, 0.215, 0.1], [0.045, 0.012, 0.12], [0, 0, 0]);
    M(b.head, G.dome(), dark, [0, 0.03, 0.02], [0.13, 0.08, 0.12], [0.2, 0, 0]);
    for (const x of [-1, 1]) seg(b.chest, [x * 0.08, 0.2, -0.12], [x * 0.12, 0.42, -0.2], 0.008, dark, 0.6, 5);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; M(b.hips, G.box(), acc, [Math.cos(a) * 0.09, -0.26, Math.sin(a) * 0.09], [0.008, 0.08, 0.06], [0, -a, 0]); }
  }
  const rotors = [];
  for (const [arm, sh, el, end] of [['arm', 'sh', 'el', 'hand'], ['leg', 'leg', 'kn', 'foot']]) {
    for (const sd of ['L', 'R']) {
      const x = sd === 'L' ? 1 : -1; const zf = arm === 'arm' ? 1 : -1;
      const from = arm === 'arm' ? v['arm' + sd] : v['leg' + sd];
      seg(from, [0, 0, 0], [x * 0.32, 0.06, zf * 0.2 * (arm === 'arm' ? 1 : 1)], 0.03, dark);
      M(b[el + sd], G.cyl(1, 10), hull, [0, 0, 0], [0.05, 0.08, 0.05]);
      M(b[el + sd], G.tor(0.08, 20), acc, [0, 0.03, 0], [0.2, 0.2, 0.2], [Math.PI / 2, 0, 0]);
      const rot = piv(b[end + sd], 'rotor', [0, 0, 0]);
      M(rot, G.box(), dark, [0, 0, 0], [0.36, 0.01, 0.04]); M(rot, G.box(), dark, [0, 0, 0], [0.04, 0.01, 0.36]);
      rotors.push(rot); void sh;
    }
  }
  up.push((dt, t) => {
    for (let i = 0; i < rotors.length; i++) rotors[i].rotation.y += dt * (i % 2 ? -28 : 28);
    core.emissiveIntensity = 1.4 + Math.max(0, Math.sin(t * 9)) * 2.2;
    coreM.scale.setScalar(0.13 * (1 + Math.max(0, Math.sin(t * 9)) * 0.15));
  });
  return { root, bones: b, height: 1.75, radius: 0.5, headY: 1.68, updaters: up };
}

function buildDragon(spec, kit) {
  const C = spec.colors, root = new THREE.Group(), up = [];
  const hull = kit.mat(C.primary, { metal: 0.8, rough: 0.35, tex: 'metalPanel' }), bronze = kit.mat(C.secondary, { metal: 0.85, rough: 0.35, tex: 'metal' });
  const gold = kit.mat(C.accent, { metal: 0.9, rough: 0.25 }), dark = kit.mat(C.skin, { metal: 0.5, rough: 0.6, tex: 'carbon' }), glow = kit.mat(C.glow, { glow: true, ei: 2 });
  const memb = kit.mat(C.glow, { glow: true, ei: 0.8, opacity: 0.45, double: true });
  const { b, v } = skeleton(root, {
    hips: [0, 1.05, -0.55], spine: [0, 0.05, 0.5], chest: [0, 0.1, 0.45], neck: [0, 0.35, 0.45], head: [0, 0.88, 0.62],
    shL: [0.5, -0.15, 0.15], elL: [0, -0.5, 0.08], handL: [0, -0.48, -0.02], shR: [-0.5, -0.15, 0.15], elR: [0, -0.5, 0.08], handR: [0, -0.48, -0.02],
    legL: [0.5, -0.1, -0.1], knL: [0, -0.45, 0.15], footL: [0, -0.42, -0.12], legR: [-0.5, -0.1, -0.1], knR: [0, -0.45, 0.15], footR: [0, -0.42, -0.12],
  });
  // body
  M(b.hips, G.sph(), hull, [0, 0.05, -0.1], [0.55, 0.48, 0.75]);
  M(b.spine, G.sph(), hull, [0, 0.05, 0], [0.6, 0.52, 0.6]);
  M(b.chest, G.sph(), hull, [0, 0, 0.1], [0.62, 0.6, 0.55]);
  for (let i = 0; i < 4; i++) M(b.spine, G.box(), bronze, [0, -0.38 + i * 0.0, -0.3 + i * 0.2], [0.5 - i * 0.03, 0.06, 0.18], [0.1, 0, 0]);
  M(b.chest, G.sph(), glow, [0, -0.05, 0.6], [0.16, 0.16, 0.1]);
  M(b.chest, G.tor(0.14, 24), gold, [0, -0.05, 0.6], 0.19);
  const spikes = [[b.hips, -0.45, 0.5], [b.hips, -0.05, 0.54], [b.spine, 0.1, 0.56], [b.chest, -0.1, 0.62], [b.chest, 0.25, 0.55]];
  for (const [p, z0, y0] of spikes) M(p, G.cone(4), gold, [0, y0, z0], [0.08, 0.35, 0.18], [-0.4, 0, 0]);
  for (const sd of ['L', 'R']) { const x = sd === 'L' ? 1 : -1; seg(b.spine, [x * 0.42, 0.15, -0.4], [x * 0.45, 0.2, 0.4], 0.02, glow); }
  // neck
  const nk = [[0, 0, 0], [0, 0.35, 0.25], [0, 0.65, 0.45], [0, 0.88, 0.62]];
  for (let i = 0; i < 3; i++) { seg(b.neck, nk[i], nk[i + 1], 0.24 - i * 0.03, hull, 0.88, HI() ? 12 : 7); M(b.neck, G.tor(0.2, 16), bronze, nk[i + 1], 0.2 - i * 0.02, [Math.PI / 2 - 0.5, 0, 0]); }
  if (MED()) { // serrated dorsal fins along the neck (one merged mesh) — strong dragon silhouette from the battle camera
    for (let i = 0; i < 5; i++) { const f = i / 4, a = nk[Math.min(2, Math.floor(f * 3))], c = nk[Math.min(3, Math.floor(f * 3) + 1)], k = f * 3 - Math.floor(f * 3);
      const r = 0.24 - f * 0.08; M(b.neck, G.claw(), gold, [0, a[1] + (c[1] - a[1]) * k + r * 0.85, a[2] + (c[2] - a[2]) * k - r * 0.45], [0.035, 0.26 - f * 0.08, 0.1], [-0.9, 0, 0]); }
  }
  if (HI()) {
    // armoured belly vents, reactor grille, hip exhausts
    for (let i = 0; i < 5; i++) M(b.chest, G.box(), dark, [0, -0.05 + (i - 2) * 0.07, 0.66], [0.2, 0.02, 0.03]);
    for (const x of [-1, 1]) { M(b.hips, G.cyl(0.7, 12), dark, [x * 0.22, 0.25, -0.75], [0.09, 0.16, 0.09], [-1.2, 0, 0]); M(b.hips, G.cyl(1, 12), glow, [x * 0.22, 0.19, -0.83], [0.065, 0.01, 0.065], [-1.2, 0, 0]); }
    for (const [p, y, z] of [[b.spine, 0.4, 0.2], [b.spine, 0.42, -0.15], [b.hips, 0.42, -0.25]]) for (const x of [-1, 1]) M(p, G.dome(), bronze, [x * 0.3, y - 0.12, z], [0.2, 0.12, 0.22], [0, 0, x * -0.6]);
  }
  // head
  M(b.head, G.box(), hull, [0, 0.05, 0.2], [0.42, 0.3, 0.55]);
  M(b.head, G.box(), bronze, [0, 0.0, 0.6], [0.32, 0.2, 0.42]);
  M(b.head, G.box(), gold, [0, 0.2, 0.25], [0.12, 0.08, 0.6]);
  const jaw = piv(b.head, 'jaw', [0, -0.1, 0.1]);
  M(jaw, G.box(), dark, [0, -0.04, 0.35], [0.3, 0.08, 0.7]);
  for (let i = 0; i < 4; i++) for (const x of [-1, 1]) M(jaw, G.cone(4), kit.mat('#e8e8e8', { metal: 0.9, rough: 0.2 }), [x * 0.11, 0.05, 0.2 + i * 0.14], [0.025, 0.08, 0.025]);
  M(b.head, G.box(), glow, [0, -0.08, 0.5], [0.26, 0.04, 0.4]); // mouth glow
  for (const sd of ['L', 'R']) {
    const x = sd === 'L' ? 1 : -1;
    M(b.head, G.sph(0), glow, [x * 0.17, 0.12, 0.38], [0.06, 0.04, 0.06]);
    const h = M(b.head, G.cone(6), gold, [x * 0.15, 0.25, -0.12], [0.06, 0.55, 0.06]); h.rotation.set(-1.1, 0, -x * 0.25);
    const h2 = M(b.head, G.cone(5), bronze, [x * 0.22, 0.12, -0.05], [0.04, 0.35, 0.04]); h2.rotation.set(-1.3, 0, -x * 0.6);
  }
  up.push((dt, t) => { jaw.rotation.x = 0.12 + Math.sin(t * 2.2) * 0.1; });
  // legs
  const steel = kit.mat('#d0d4dc', { metal: 0.9, rough: 0.2 });
  for (const sd of ['L', 'R']) {
    const x = sd === 'L' ? 1 : -1;
    M(b['sh' + sd], G.sph(), bronze, [0, 0, 0], [0.24, 0.22, 0.26]);
    seg(v['arm' + sd], [0, 0, 0], [0, -0.5, 0.08], 0.16, hull, 0.8);
    M(b['el' + sd], G.sph(0), gold, [0, 0, 0], 0.13);
    seg(b['el' + sd], [0, 0, 0], [0, -0.48, -0.02], 0.12, dark, 0.85);
    M(b['hand' + sd], G.box(), hull, [0, -0.02, 0.08], [0.28, 0.1, 0.34]);
    for (let i = -1; i <= 1; i++) M(b['hand' + sd], G.cone(4), steel, [i * 0.09, -0.03, 0.3], [0.035, 0.16, 0.035], [Math.PI / 2, 0, 0]);
    M(v['leg' + sd], G.sph(), bronze, [0, 0, 0], [0.28, 0.3, 0.32]);
    seg(v['leg' + sd], [0, 0, 0], [0, -0.45, 0.15], 0.2, hull, 0.75);
    M(b['kn' + sd], G.sph(0), gold, [0, 0, 0], 0.13);
    seg(b['kn' + sd], [0, 0, 0], [0, -0.42, -0.12], 0.13, dark, 0.8);
    M(b['foot' + sd], G.box(), hull, [0, -0.03, 0.1], [0.3, 0.1, 0.36]);
    for (let i = -1; i <= 1; i++) M(b['foot' + sd], G.cone(4), steel, [i * 0.09, -0.04, 0.32], [0.035, 0.15, 0.035], [Math.PI / 2, 0, 0]);
    if (HI()) { M(b['sh' + sd], G.dome(), gold, [x * 0.05, 0.08, 0], [0.26, 0.16, 0.28], [0, 0, -x * 0.5]); M(v['leg' + sd], G.dome(), gold, [x * 0.08, 0.05, 0], [0.3, 0.18, 0.33], [0, 0, -x * 0.55]); }
    // wings
    const wing = piv(b.chest, 'wing' + sd, [x * 0.4, 0.45, -0.05]);
    const wp = [[0, 0, 0], [1.2 * x, 0.5, -0.2], [2.2 * x, 0.1, -0.4], [1.9 * x, -0.3, -0.75], [1.4 * x, -0.5, -0.95]];
    seg(wing, wp[0], wp[1], 0.07, bronze, 0.7);
    for (let i = 2; i < 5; i++) seg(wing, wp[1], wp[i], 0.035, hull, 0.5);
    M(wing, wingGeo(x), memb);
    M(wing, G.cone(4), gold, wp[1], [0.06, 0.22, 0.06], [0, 0, -x * 0.8]);
    if (HI()) for (let i = 2; i < 5; i++) M(wing, G.claw(), steel, wp[i], [0.03, 0.18, 0.03], [0, 0, -x * (1.2 + i * 0.25)]);
    up.push((dt, t) => { wing.rotation.z = x * (0.15 + Math.sin(t * 1.7) * 0.22); wing.rotation.y = x * 0.25; });
  }
  // tail
  const tail = []; let p = piv(b.hips, 'tail0', [0, 0.05, -0.72]); tail.push(p);
  for (let i = 0; i < 6; i++) {
    const r = 0.22 - i * 0.03;
    seg(p, [0, 0, 0], [0, -0.03, -0.38], r, i % 2 ? bronze : hull, 0.85);
    const n = piv(p, 'tail' + (i + 1), [0, -0.03, -0.38]); tail.push(n); p = n;
  }
  M(p, G.oct(), glow, [0, 0, -0.15], [0.05, 0.22, 0.32]);
  M(p, G.oct(), gold, [0, 0, -0.15], [0.03, 0.3, 0.42]);
  up.push((dt, t) => { for (let i = 0; i < tail.length; i++) { tail[i].rotation.y = Math.sin(t * 1.5 - i * 0.6) * 0.12; tail[i].rotation.x = 0.05; } });
  return { root, bones: b, height: 2.85, radius: 0.95, headY: 2.65, updaters: up };
}

function buildQueen(spec, kit) {
  const C = spec.colors, root = new THREE.Group(), up = [];
  const shell = kit.mat(C.primary, { metal: 0.45, rough: 0.3, tex: 'scales', ns: 0.35 }), shell2 = kit.mat(C.secondary, { metal: 0.35, rough: 0.4, tex: 'scales', ns: 0.35 });
  const leg = kit.mat(C.skin, { metal: 0.3, rough: 0.5, tex: 'leather' }), acc = kit.mat(C.accent, { metal: 0.5, rough: 0.3 }), glow = kit.mat(C.glow, { glow: true, ei: 1.8 });
  const wingM = kit.mat('#bff7ff', { glow: true, ei: 0.5, opacity: 0.35, double: true });
  const { b, v } = skeleton(root, {
    hips: [0, 0.9, -0.1], spine: [0, 0.15, 0.15], chest: [0, 0.55, 0.05], neck: [0, 0.38, 0.05], head: [0, 0.12, 0.05],
    shL: [0.38, 0.2, 0.05], elL: [0.12, -0.5, 0.2], handL: [0, -0.45, 0.25], shR: [-0.38, 0.2, 0.05], elR: [-0.12, -0.5, 0.2], handR: [0, -0.45, 0.25],
    legL: [0.42, -0.1, -0.1], knL: [0.42, 0.28, 0.12], footL: [0.15, -1.08, 0.15], legR: [-0.42, -0.1, -0.1], knR: [-0.42, 0.28, 0.12], footR: [-0.15, -1.08, 0.15],
  });
  // abdomen
  M(b.hips, G.sph(), shell, [0, 0.1, -0.85], [0.55, 0.45, 0.85]);
  for (let i = 0; i < 3; i++) M(b.hips, G.tor(0.1, 20), acc, [0, 0.1, -0.5 - i * 0.32], [0.5 - i * 0.06, 0.42 - i * 0.05, 0.4], [0, 0, 0]);
  for (let i = 0; i < 6; i++) { const x = (i % 2 ? 1 : -1); M(b.hips, G.sph(0), glow, [x * 0.42, -0.05 + (i >> 1) * 0.12, -0.7 - (i >> 1) * 0.28], 0.11); }
  M(b.hips, G.cone(6), acc, [0, 0.05, -1.75], [0.12, 0.4, 0.12], [-Math.PI / 2, 0, 0]);
  if (MED()) for (let i = 0; i < 4; i++) M(b.hips, G.dome(), shell2, [0, 0.36 - Math.abs(i - 1.5) * 0.06, -0.42 - i * 0.28], [0.44 - Math.abs(i - 1.5) * 0.08, 0.14, 0.2], [-0.2, 0, 0]);
  if (HI()) { for (let i = 0; i < 5; i++) M(b.hips, G.claw(), acc, [0, 0.5 - Math.abs(i - 2) * 0.06, -0.35 - i * 0.26], [0.03, 0.22, 0.05], [-0.7, 0, 0]);
    M(b.chest, G.dome(), shell2, [0, 0.3, -0.05], [0.4, 0.16, 0.32], [-0.15, 0, 0]);
    for (const x of [-1, 1]) M(b.head, G.claw(), acc, [x * 0.12, -0.1, 0.25], [0.035, 0.28, 0.05], [Math.PI / 2, -x * Math.PI / 2, 0]); }
  // thorax / chest
  M(b.spine, G.sph(), shell2, [0, 0.25, 0.05], [0.38, 0.45, 0.32]);
  M(b.chest, G.sph(), shell, [0, 0.1, 0], [0.42, 0.32, 0.34]);
  M(b.chest, G.box(), acc, [0, 0.1, 0.3], [0.3, 0.3, 0.06]);
  M(b.chest, G.sph(0), glow, [0, 0.12, 0.34], 0.07);
  // head
  M(b.head, G.sph(), shell2, [0, 0.08, 0.08], [0.26, 0.22, 0.28]);
  for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.32; const c = M(b.head, G.cone(5), acc, [Math.sin(a) * 0.2, 0.32, -0.05 + Math.cos(a) * 0.05], [0.04, 0.32 - Math.abs(i - 3) * 0.05, 0.04]); c.rotation.z = -a * 0.7; c.rotation.x = -0.3;
    M(b.head, G.sph(0), glow, [Math.sin(a) * 0.2 * 1.05, 0.32 + (0.32 - Math.abs(i - 3) * 0.05) * 0.5, -0.05], 0.025); }
  for (const sd of ['L', 'R']) {
    const x = sd === 'L' ? 1 : -1;
    for (let i = 0; i < 3; i++) M(b.head, G.sph(0), glow, [x * (0.1 + i * 0.05), 0.12 + i * 0.04, 0.3 - i * 0.05], 0.035);
    M(b.head, G.cone(5), acc, [x * 0.1, -0.06, 0.32], [0.04, 0.22, 0.04], [Math.PI / 2 - 0.3, x * 0.5, 0]);
    // scythe arms
    M(b['sh' + sd], G.cone(5), acc, [0, 0.1, 0], [0.08, 0.3, 0.08], [0, 0, -x * 0.4]);
    M(b['sh' + sd], G.sph(0), shell2, [0, 0, 0], 0.12);
    seg(v['arm' + sd], [0, 0, 0], [x * 0.12, -0.5, 0.2], 0.08, leg, 0.8);
    M(b['el' + sd], G.sph(0), acc, [0, 0, 0], 0.08);
    seg(b['el' + sd], [0, 0, 0], [0, -0.45, 0.25], 0.07, shell, 0.7);
    M(b['hand' + sd], G.cone(4), acc, [0, -0.35, 0.12], [0.06, 0.8, 0.16], [0.3, 0, 0]);
    M(b['hand' + sd], G.box(), glow, [0, -0.35, 0.2], [0.015, 0.7, 0.03], [0.3, 0, 0]);
    // bone legs (front pair)
    seg(v['leg' + sd], [0, 0, 0], [x * 0.42, 0.28, 0.12], 0.07, leg, 0.8);
    M(b['kn' + sd], G.sph(0), acc, [0, 0, 0], 0.07);
    seg(b['kn' + sd], [0, 0, 0], [x * 0.15, -1.08, 0.15], 0.06, leg, 0.35);
    // extra rear pair mimicking the opposite bone leg (gait)
    const eL = piv(b.hips, 'xleg' + sd, [x * 0.42, -0.05, -0.65]);
    seg(eL, [0, 0, 0], [x * 0.45, 0.25, -0.15], 0.065, leg, 0.8);
    const eK = piv(eL, 'xknee' + sd, [x * 0.45, 0.25, -0.15]);
    M(eK, G.sph(0), acc, [0, 0, 0], 0.065);
    seg(eK, [0, 0, 0], [x * 0.18, -1.1, -0.2], 0.055, leg, 0.35);
    const other = sd === 'L' ? 'R' : 'L';
    up.push(() => { eL.rotation.x = -(b['leg' + other].rotation.x || 0); eK.rotation.x = -(b['kn' + other].rotation.x || 0); });
    // wings
    for (let i = 0; i < 2; i++) {
      const wg = piv(b.chest, 'wing' + sd + i, [x * 0.15, 0.25 - i * 0.12, -0.28]);
      M(wg, G.sph(), wingM, [x * 0.75, 0, -0.25], [0.8, 0.02, 0.28], [0, x * (0.5 + i * 0.35), 0]);
      up.push((dt, t) => { wg.rotation.z = x * (0.35 + Math.sin(t * 22 + i) * 0.18); });
    }
  }
  return { root, bones: b, height: 2.6, radius: 1.0, headY: 2.5, updaters: up };
}

function buildCrystalGiant(spec, kit) {
  const C = spec.colors, root = new THREE.Group(), up = [];
  const rock = kit.mat(C.primary, { metal: 0.05, rough: 0.9, flat: true, tex: 'leather', ns: 0.7 }), rock2 = kit.mat(C.secondary, { metal: 0.05, rough: 0.95, flat: true, tex: 'leather', ns: 0.7 });
  const cry = kit.mat(C.accent, { glow: true, ei: 0.7, flat: true, opacity: 0.92 }), core = kit.mat(C.glow, { glow: true, ei: 2.2 });
  const { b, v } = skeleton(root, {
    hips: [0, 1.02, 0], spine: [0, 0.15, 0], chest: [0, 0.45, 0], neck: [0, 0.55, 0.05], head: [0, 0.02, 0.1],
    shL: [0.75, 0.35, 0], elL: [0, -0.55, 0], handL: [0, -0.55, 0.05], shR: [-0.75, 0.35, 0], elR: [0, -0.55, 0], handR: [0, -0.55, 0.05],
    legL: [0.3, -0.1, 0], knL: [0, -0.45, 0], footL: [0, -0.4, 0], legR: [-0.3, -0.1, 0], knR: [0, -0.45, 0], footR: [0, -0.4, 0],
  });
  M(b.hips, G.ico(), rock2, [0, 0, 0], [0.42, 0.3, 0.32]);
  M(b.spine, G.ico(1), rock, [0, 0.15, 0], [0.45, 0.38, 0.35]);
  M(b.chest, G.ico(1), rock, [0, 0.15, 0], [0.7, 0.55, 0.5]);
  M(b.chest, G.oct(), core, [0, 0.15, 0.45], [0.15, 0.2, 0.1]);
  if (HI()) { // glowing fault lines radiating from the core + a heavier brow ridge
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + 0.3; M(b.chest, G.box(), core, [Math.cos(a) * 0.26, 0.15 + Math.sin(a) * 0.22, 0.4 - Math.abs(Math.sin(a)) * 0.08], [0.24, 0.018, 0.02], [0, 0, a]); }
    M(b.head, G.dod(), rock2, [0, 0.2, 0.12], [0.2, 0.07, 0.12]);
    for (let i = 0; i < 5; i++) M(b.spine, G.oct(), cry, [(i - 2) * 0.16, 0.28 + (i % 2) * 0.08, -0.32], [0.07, 0.3 - Math.abs(i - 2) * 0.06, 0.07], [-0.5, 0, (i - 2) * 0.25]);
  }
  // crystal clusters on shoulders/back
  const clusters = [[0.45, 0.6, -0.15, 0.3, 0.55], [-0.45, 0.6, -0.15, -0.3, 0.55], [0.2, 0.7, -0.3, 0.1, 0.7], [-0.15, 0.68, -0.32, -0.15, 0.6],
    [0, 0.55, -0.42, 0, 0.5], [0.55, 0.45, 0.05, 0.6, 0.4], [-0.55, 0.45, 0.05, -0.6, 0.4], [0.3, 0.35, -0.45, 0.2, 0.45], [-0.3, 0.35, -0.45, -0.2, 0.45]];
  for (const [x, y, z, rz, h] of clusters) M(b.chest, G.oct(), cry, [x, y, z], [0.12, h, 0.12], [-0.4, 0, -rz]);
  M(b.head, G.ico(), rock, [0, 0.1, 0.05], [0.2, 0.2, 0.2]);
  for (let i = 0; i < 3; i++) M(b.head, G.oct(), cry, [(i - 1) * 0.1, 0.3, -0.02], [0.05, 0.2 - Math.abs(i - 1) * 0.06, 0.05], [0, 0, (1 - i) * 0.3]);
  for (const x of [-1, 1]) M(b.head, G.sph(0), core, [x * 0.08, 0.13, 0.22], [0.04, 0.025, 0.02]);
  for (const sd of ['L', 'R']) {
    const x = sd === 'L' ? 1 : -1;
    M(b['sh' + sd], G.ico(1), rock2, [0, 0.05, 0], 0.32);
    M(b['sh' + sd], G.oct(), cry, [x * 0.1, 0.35, -0.05], [0.1, 0.35, 0.1], [0, 0, -x * 0.35]);
    seg(v['arm' + sd], [0, 0, 0], [0, -0.55, 0], 0.17, rock, 1.0, 6);
    M(v['arm' + sd], G.oct(), cry, [x * 0.14, -0.25, -0.05], [0.06, 0.22, 0.06], [0, 0, -x * 1.0]);
    M(b['el' + sd], G.ico(), rock2, [0, 0, 0], 0.16);
    seg(b['el' + sd], [0, 0, 0], [0, -0.5, 0.05], 0.18, rock, 1.3, 6);
    M(b['hand' + sd], G.ico(1), cry, [0, -0.05, 0.03], [0.3, 0.32, 0.3]);
    M(b['hand' + sd], G.ico(), rock2, [0, 0.08, 0], 0.22);
    seg(v['leg' + sd], [0, 0, 0], [0, -0.45, 0], 0.2, rock, 1.0, 6);
    M(b['kn' + sd], G.ico(), rock2, [0, 0, 0.02], 0.2);
    seg(b['kn' + sd], [0, 0, 0], [0, -0.4, 0], 0.22, rock, 1.15, 6);
    M(b['foot' + sd], G.ico(), rock2, [0, 0.05, 0.08], [0.28, 0.13, 0.36]);
    M(b['kn' + sd], G.oct(), cry, [x * 0.12, -0.15, -0.08], [0.05, 0.18, 0.05], [0, 0, -x * 0.7]);
  }
  // orbiting shards
  const orb = piv(b.chest, 'shards', [0, 0.1, 0]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; M(orb, G.oct(), cry, [Math.cos(a) * 1.1, Math.sin(i * 2.1) * 0.25, Math.sin(a) * 1.1], [0.07, 0.16, 0.07]); }
  up.push((dt, t) => { orb.rotation.y += dt * 0.7; core.emissiveIntensity = 1.8 + Math.sin(t * 2.5) * 0.6; });
  return { root, bones: b, height: 3.0, radius: 0.85, headY: 2.6, updaters: up };
}

function buildVoidStar(spec, kit) {
  const C = spec.colors, root = new THREE.Group(), up = [];
  const coreM = kit.mat(C.primary, { metal: 0.9, rough: 0.15 }), shellM = kit.mat(C.accent, { glow: true, ei: 1.2, opacity: 0.28 });
  const glow = kit.mat(C.glow, { glow: true, ei: 2.2 }), dark = kit.mat(C.secondary, { metal: 0.6, rough: 0.4 }), white = kit.mat('#ffffff', { glow: true, ei: 2.5 });
  const { b, v } = skeleton(root, {
    hips: [0, 1.8, 0], spine: [0, 0.2, 0], chest: [0, 0.3, 0], neck: [0, 0, 0.42], head: [0, 0, 0.15],
    shL: [0.55, -0.1, 0.1], elL: [0.25, -0.45, 0.1], handL: [0.05, -0.5, 0.15], shR: [-0.55, -0.1, 0.1], elR: [-0.25, -0.45, 0.1], handR: [-0.05, -0.5, 0.15],
    legL: [0.22, -0.3, 0], knL: [0.02, -0.5, -0.05], footL: [0, -0.5, -0.1], legR: [-0.22, -0.3, 0], knR: [-0.02, -0.5, -0.05], footR: [0, -0.5, -0.1],
  });
  M(b.chest, G.sph(), coreM, [0, 0, 0], 0.6);
  M(b.chest, G.sph(), shellM, [0, 0, 0], 0.68);
  M(b.spine, G.sph(), dark, [0, -0.05, 0], [0.4, 0.3, 0.4]);
  // corona spikes
  const corona = piv(b.chest, 'corona');
  const dirs = [];
  for (let i = 0; i < 14; i++) { const y = 1 - (i + 0.5) / 14 * 2, r = Math.sqrt(1 - y * y), a = i * 2.39996; dirs.push(new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r)); }
  for (const d of dirs) { const c = new THREE.Mesh(G.cone(5), glow); c.scale.set(0.07, 0.45, 0.07); c.position.copy(d).multiplyScalar(0.78); c.quaternion.setFromUnitVectors(_up, d); corona.add(c); }
  // rings
  const r1 = dyn(M(b.chest, G.tor(0.025, 48), glow, [0, 0, 0], 1.15, [Math.PI / 2 + 0.35, 0, 0]));
  const r2 = dyn(M(b.chest, G.tor(0.02, 48), kit.mat(C.accent, { glow: true, ei: 1.6 }), [0, 0, 0], 1.35, [Math.PI / 2 - 0.5, 0.4, 0]));
  // eye
  M(b.head, G.sph(), white, [0, 0, 0], [0.22, 0.2, 0.12]);
  const pupil = dyn(M(b.head, G.sph(0), coreM, [0, 0, 0.1], [0.09, 0.14, 0.05]));
  M(b.head, G.tor(0.12, 24), dark, [0, 0, 0.02], 0.24);
  // tendrils (arms) and lower tendrils (legs)
  for (const sd of ['L', 'R']) {
    const x = sd === 'L' ? 1 : -1;
    M(b['sh' + sd], G.sph(0), dark, [0, 0, 0], 0.12);
    seg(v['arm' + sd], [0, 0, 0], [x * 0.25, -0.45, 0.1], 0.09, dark, 0.8);
    M(b['el' + sd], G.sph(0), glow, [0, 0, 0], 0.06);
    seg(b['el' + sd], [0, 0, 0], [x * 0.05, -0.5, 0.15], 0.075, dark, 0.6);
    M(b['hand' + sd], G.ico(1), glow, [0, -0.05, 0], 0.15);
    seg(v['leg' + sd], [0, 0, 0], [x * 0.02, -0.5, -0.05], 0.1, dark, 0.75);
    M(b['kn' + sd], G.sph(0), glow, [0, 0, 0], 0.05);
    seg(b['kn' + sd], [0, 0, 0], [0, -0.5, -0.1], 0.075, dark, 0.3);
    M(b['foot' + sd], G.oct(), glow, [0, -0.05, 0], [0.05, 0.12, 0.05]);
  }
  // orbiting stars
  const stars = piv(b.chest, 'stars');
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; M(stars, G.ico(0), white, [Math.cos(a) * 1.6, Math.sin(i * 1.3) * 0.5, Math.sin(a) * 1.6], 0.05 + (i % 3) * 0.02); }
  up.push((dt, t) => {
    corona.rotation.y += dt * 0.4; corona.rotation.x = Math.sin(t * 0.3) * 0.3;
    r1.rotation.z += dt * 0.8; r2.rotation.z -= dt * 0.55; stars.rotation.y -= dt * 0.5; stars.rotation.x = Math.sin(t * 0.2) * 0.4;
    const k = 1 + Math.sin(t * 1.8) * 0.06; corona.scale.set(k, k, k);
    pupil.scale.y = 0.14 * (Math.sin(t * 0.7) > 0.97 ? 0.2 : 1);
  });
  return { root, bones: b, height: 3.4, radius: 0.9, headY: 2.95, updaters: up };
}

const CUSTOM = { insect: buildInsect, drone: buildDrone, dragon: buildDragon, queen: buildQueen, crystal_giant: buildCrystalGiant, void_star: buildVoidStar };

/* ------------------------------------------------------------------ v2 custom (non-humanoid) builders */
// Same contract as the v1 builders: { root, bones (standard names), height, radius, headY, updaters } in native units.
const sideX = (sd) => (sd === 'L' ? 1 : -1);

// m2_tamir_dronu — medical repair drone: rounded hull with glowing cross, two ducted fans (arm bones), two manipulator arms (leg bones).
function buildRepairDrone(spec, kit) {
  const C = spec.colors, root = new THREE.Group(), up = [];
  const hull = kit.mat(C.primary, { metal: 0.5, rough: 0.3, tex: 'metalPanel' }), dark = kit.mat(C.secondary, { metal: 0.7, rough: 0.4 });
  const grey = kit.mat(C.skin, { metal: 0.8, rough: 0.35 }), glow = kit.mat(C.glow, { glow: true, ei: 2.2 });
  const field = kit.mat(C.accent, { glow: true, ei: 0.55, opacity: 0.1, double: true }); // v3: was 0.22/1.2 → read as a solid green pyramid under bloom
  const { b, v } = skeleton(root, {
    hips: [0, 1.5, 0], spine: [0, 0, 0], chest: [0, 0.04, 0], neck: [0, 0.02, 0.28], head: [0, 0, 0.04],
    shL: [0.3, 0.02, 0], elL: [0.24, 0, 0], handL: [0, 0, 0], shR: [-0.3, 0.02, 0], elR: [-0.24, 0, 0], handR: [0, 0, 0],
    legL: [0.11, -0.16, 0.06], knL: [0, -0.22, 0.07], footL: [0, -0.17, 0.05], legR: [-0.11, -0.16, 0.06], knR: [0, -0.22, 0.07], footR: [0, -0.17, 0.05],
  });
  M(b.chest, G.sph(), hull, [0, 0, 0], [0.32, 0.19, 0.34]);
  M(b.chest, G.sph(), hull, [0, 0.1, -0.02], [0.24, 0.12, 0.26]);
  M(b.chest, G.tor(0.12, 28), dark, [0, -0.02, 0], [0.33, 0.33, 0.33], [Math.PI / 2, 0, 0]);
  const crossA = dyn(M(b.chest, G.box(), glow, [0, 0.215, 0], [0.18, 0.02, 0.055]));
  const crossB = dyn(M(b.chest, G.box(), glow, [0, 0.215, 0], [0.055, 0.02, 0.18]));
  M(b.chest, G.box(), glow, [0, 0.06, 0.3], [0.1, 0.03, 0.02]); M(b.chest, G.box(), glow, [0, 0.06, 0.3], [0.03, 0.1, 0.02]);
  M(b.hips, G.cyl(0.6, 10), dark, [0, -0.15, 0], [0.12, 0.1, 0.12]);
  const beam = dyn(M(b.hips, gcache('beamCone', () => new THREE.ConeGeometry(1, 1, 14, 1, true)), field, [0, -0.75, 0.05], [0.3, 1.0, 0.3]));
  const beamRing = HI() && dyn(M(root, G.tor(0.05, 28), kit.mat(C.accent, { glow: true, ei: 1.4, opacity: 0.5 }), [0, 0.26, 0.05], [0.3, 0.3, 0.3], [Math.PI / 2, 0, 0]));
  M(b.head, G.cyl(1, 12), dark, [0, 0, 0], [0.09, 0.07, 0.09], [Math.PI / 2, 0, 0]);
  const eye = dyn(M(b.head, G.sph(), glow, [0, 0, 0.04], [0.06, 0.06, 0.04]));
  const rotors = [];
  for (const sd of ['L', 'R']) {
    const x = sideX(sd);
    seg(v['arm' + sd], [0, 0, 0], [x * 0.24, 0, 0], 0.03, dark);
    M(b['el' + sd], G.tor(0.12, 24), hull, [0, 0, 0], [0.17, 0.17, 0.17], [Math.PI / 2, 0, 0]);
    M(b['el' + sd], G.cyl(1, 8), dark, [0, 0, 0], [0.035, 0.06, 0.035]);
    const rot = piv(b['hand' + sd], 'rotor');
    M(rot, G.box(), grey, [0, 0, 0], [0.3, 0.008, 0.035]); M(rot, G.box(), grey, [0, 0, 0], [0.035, 0.008, 0.3]);
    rotors.push(rot);
    // manipulator arms (leg bones)
    seg(v['leg' + sd], [0, 0, 0], [0, -0.22, 0.07], 0.022, grey);
    M(b['kn' + sd], G.sph(0), dark, [0, 0, 0], 0.035);
    seg(b['kn' + sd], [0, 0, 0], [0, -0.17, 0.05], 0.018, grey, 0.8);
    if (sd === 'L') M(b['foot' + sd], G.cone(8), glow, [0, -0.03, 0], [0.03, 0.07, 0.03], [Math.PI, 0, 0]);
    else { M(b['foot' + sd], G.box(), dark, [0.02, -0.04, 0], [0.012, 0.07, 0.02], [0, 0, 0.3]); M(b['foot' + sd], G.box(), dark, [-0.02, -0.04, 0], [0.012, 0.07, 0.02], [0, 0, -0.3]); }
  }
  up.push((dt, t) => {
    for (let i = 0; i < rotors.length; i++) rotors[i].rotation.y += dt * (i % 2 ? -30 : 30);
    const k = 0.5 + 0.5 * Math.sin(t * 3);
    glow.emissiveIntensity = 1.6 + k * 1.2; crossA.scale.y = crossB.scale.y = 0.02 * (1 + k);
    beam.scale.set(0.28 + k * 0.05, 1.0, 0.28 + k * 0.05); beam.rotation.y += dt * 0.8; if (beamRing) beamRing.scale.setScalar(0.26 + k * 0.08);
    eye.scale.z = 0.04 * (Math.sin(t * 0.9) > 0.96 ? 0.3 : 1);
  });
  return { root, bones: b, height: 1.8, radius: 0.5, headY: 1.62, updaters: up };
}

// m2_kara_kuzgun — giant shadow raven: flapping two-part wings (own pivots), beak, fanned tail, talons on leg bones.
function buildRaven(spec, kit) {
  const C = spec.colors, root = new THREE.Group(), up = [];
  const feather = kit.mat(C.primary, { metal: 0.25, rough: 0.5, tex: 'scales', ns: 0.3 }), feather2 = kit.mat(C.secondary, { metal: 0.2, rough: 0.55, double: true, tex: 'fabric' });
  const beakM = kit.mat(C.accent, { metal: 0.6, rough: 0.3 }), glow = kit.mat(C.glow, { glow: true, ei: 2.2 });
  const smoke = kit.mat(C.glow, { glow: true, ei: 0.8, opacity: 0.25, double: true });
  const { b, v } = skeleton(root, {
    hips: [0, 1.55, -0.05], spine: [0, 0.02, 0.1], chest: [0, 0.02, 0.12], neck: [0, 0.1, 0.16], head: [0, 0.06, 0.06],
    shL: [0.1, 0.0, 0.02], elL: [0.06, -0.1, 0.04], handL: [0, -0.08, 0.03], shR: [-0.1, 0.0, 0.02], elR: [-0.06, -0.1, 0.04], handR: [0, -0.08, 0.03],
    legL: [0.08, -0.12, 0.0], knL: [0, -0.15, 0.04], footL: [0, -0.12, 0.02], legR: [-0.08, -0.12, 0.0], knR: [0, -0.15, 0.04], footR: [0, -0.12, 0.02],
  });
  M(b.spine, G.sph(), feather, [0, 0, -0.04], [0.17, 0.15, 0.3]);
  M(b.chest, G.sph(), feather, [0, 0.02, 0.06], [0.16, 0.16, 0.19]);
  seg(b.neck, [0, -0.06, -0.02], [0, 0.06, 0.02], 0.08, feather, 0.8);
  M(b.head, G.sph(), feather, [0, 0.02, 0], [0.11, 0.1, 0.12]);
  M(b.head, G.cone(5), beakM, [0, 0, 0.19], [0.045, 0.16, 0.05], [Math.PI / 2, 0, 0]);
  for (const sd of ['L', 'R']) { const x = sideX(sd); M(b.head, G.sph(0), glow, [x * 0.065, 0.04, 0.07], [0.028, 0.022, 0.02]);
    M(b.head, G.cone(4), feather2, [x * 0.03, 0.11, -0.05], [0.025, 0.12, 0.02], [-0.9, 0, x * 0.25]); }
  // tail fan
  const tail = piv(b.hips, 'tailFan', [0, 0.02, -0.3]);
  for (let i = 0; i < 5; i++) { const a = (i - 2) * 0.28; const f = M(tail, G.box(), feather2, [Math.sin(a) * 0.16, 0, -Math.cos(a) * 0.16], [0.07, 0.012, 0.34]); f.rotation.y = a; }
  // wings: shoulder pivot → inner panel, elbow pivot → outer panel + primaries
  const wings = [];
  for (const sd of ['L', 'R']) {
    const x = sideX(sd);
    const w1 = piv(b.chest, 'wing' + sd, [x * 0.12, 0.08, 0]);
    M(w1, G.box(), feather2, [x * 0.24, 0, -0.08], [0.48, 0.022, 0.3]);
    M(w1, G.box(), feather, [x * 0.22, 0.012, 0.04], [0.44, 0.03, 0.08]);
    const w2 = piv(w1, 'wingTip' + sd, [x * 0.48, 0, 0]);
    M(w2, G.box(), feather2, [x * 0.2, 0, -0.1], [0.4, 0.018, 0.26]);
    for (let i = 0; i < 5; i++) { const f = M(w2, G.box(), feather2, [x * (0.36 + i * 0.04), 0, -0.12 - i * 0.035], [0.06, 0.012, 0.34]); f.rotation.y = x * (0.25 + i * 0.18); }
    M(w2, G.box(), smoke, [x * 0.3, 0, -0.18], [0.5, 0.005, 0.38]);
    wings.push([w1, w2, x]);
    // small fore-claws (arm bones) and talons (leg bones)
    seg(v['arm' + sd], [0, 0, 0], [x * 0.06, -0.1, 0.04], 0.02, feather);
    seg(b['el' + sd], [0, 0, 0], [0, -0.08, 0.03], 0.015, beakM);
    M(b['hand' + sd], G.cone(4), beakM, [0, -0.02, 0.02], [0.015, 0.05, 0.015], [Math.PI * 0.8, 0, 0]);
    seg(v['leg' + sd], [0, 0, 0], [0, -0.15, 0.04], 0.04, feather, 0.7);
    seg(b['kn' + sd], [0, 0, 0], [0, -0.12, 0.02], 0.018, beakM);
    for (let i = 0; i < 3; i++) M(b['foot' + sd], G.cone(4), beakM, [(i - 1) * 0.025, -0.01, 0.04], [0.012, 0.07, 0.012], [Math.PI / 2 + 0.6, 0, (i - 1) * 0.4]);
  }
  up.push((dt, t) => {
    const f = Math.sin(t * 7);
    for (const [w1, w2, x] of wings) { w1.rotation.z = x * (0.15 + f * 0.55); w2.rotation.z = x * (0.1 + Math.sin(t * 7 - 0.7) * 0.45); }
    tail.rotation.x = Math.sin(t * 2.1) * 0.12;
  });
  return { root, bones: b, height: 1.95, radius: 0.55, headY: 1.9, updaters: up };
}

// m2_igne_ari — giant wasp: striped abdomen with stinger, compound eyes, four fast translucent wings.
function buildWasp(spec, kit) {
  const C = spec.colors, root = new THREE.Group(), up = [];
  const black = kit.mat(C.primary, { metal: 0.35, rough: 0.35, tex: 'scales', ns: 0.25 }), yellow = kit.mat(C.secondary, { metal: 0.3, rough: 0.4, tex: 'scales', ns: 0.25 });
  const leg = kit.mat(C.skin, { metal: 0.2, rough: 0.5 }), glow = kit.mat(C.glow, { glow: true, ei: 2 }), acc = kit.mat(C.accent, { glow: true, ei: 1.2 });
  const wingM = kit.mat('#e8f4ff', { metal: 0.1, rough: 0.2, opacity: 0.32, double: true });
  const { b, v } = skeleton(root, {
    hips: [0, 1.45, -0.05], spine: [0, 0.01, 0.12], chest: [0, 0.01, 0.1], neck: [0, 0.04, 0.14], head: [0, 0.02, 0.05],
    shL: [0.08, -0.06, 0.04], elL: [0.12, -0.1, 0.06], handL: [0.03, -0.2, 0.06], shR: [-0.08, -0.06, 0.04], elR: [-0.12, -0.1, 0.06], handR: [-0.03, -0.2, 0.06],
    legL: [0.07, -0.06, 0.02], knL: [0.14, -0.08, -0.06], footL: [0.02, -0.24, -0.05], legR: [-0.07, -0.06, 0.02], knR: [-0.14, -0.08, -0.06], footR: [-0.02, -0.24, -0.05],
  });
  const ab = piv(b.hips, 'abdomen', [0, 0, -0.06]);
  const segs = [[0, -0.02, -0.08, 0.11, yellow], [0, -0.06, -0.21, 0.14, black], [0, -0.11, -0.33, 0.13, yellow], [0, -0.17, -0.42, 0.1, black], [0, -0.22, -0.48, 0.065, yellow]];
  for (const [x, y, z, r, m] of segs) M(ab, G.sph(), m, [x, y, z], [r, r * 0.9, r * 1.05]);
  M(ab, G.cone(6), acc, [0, -0.28, -0.55], [0.025, 0.14, 0.025], [-2.4, 0, 0]);
  M(b.spine, G.sph(), black, [0, 0, -0.02], [0.1, 0.09, 0.1]);
  M(b.chest, G.sph(), black, [0, 0, 0.02], [0.12, 0.11, 0.13]);
  M(b.chest, G.sph(), yellow, [0, 0.06, 0.02], [0.09, 0.06, 0.1]);
  M(b.head, G.sph(), yellow, [0, 0, 0.03], [0.1, 0.09, 0.085]);
  for (const sd of ['L', 'R']) {
    const x = sideX(sd);
    M(b.head, G.sph(), glow, [x * 0.07, 0.02, 0.05], [0.045, 0.065, 0.05]);
    M(b.head, G.cone(4), black, [x * 0.03, -0.07, 0.1], [0.018, 0.07, 0.018], [Math.PI / 2 + 0.7, 0, x * 0.5]);
    seg(b.head, [x * 0.03, 0.07, 0.07], [x * 0.09, 0.22, 0.2], 0.008, black);
    seg(v['arm' + sd], [0, 0, 0], [x * 0.12, -0.1, 0.06], 0.018, leg); M(b['el' + sd], G.sph(0), yellow, [0, 0, 0], 0.022);
    seg(b['el' + sd], [0, 0, 0], [x * 0.03, -0.2, 0.06], 0.013, leg, 0.6);
    seg(v['leg' + sd], [0, 0, 0], [x * 0.14, -0.08, -0.06], 0.02, leg); M(b['kn' + sd], G.sph(0), yellow, [0, 0, 0], 0.024);
    seg(b['kn' + sd], [0, 0, 0], [x * 0.02, -0.24, -0.05], 0.014, leg, 0.6);
    seg(b.chest, [x * 0.08, -0.07, 0], [x * 0.2, -0.2, 0.0], 0.016, leg); seg(b.chest, [x * 0.2, -0.2, 0.0], [x * 0.22, -0.4, -0.02], 0.012, leg, 0.6);
  }
  const wings = [];
  for (const sd of ['L', 'R']) for (const [zo, len] of [[0.02, 0.38], [-0.06, 0.28]]) {
    const x = sideX(sd), p = piv(b.chest, 'wing' + sd + zo, [x * 0.06, 0.1, zo]);
    const w = M(p, G.sph(), wingM, [x * len * 0.5, 0, -0.05], [len * 0.5, 0.004, len * 0.16]); w.rotation.y = x * 0.35;
    wings.push([p, x, zo]);
  }
  up.push((dt, t) => {
    for (const [p, x, zo] of wings) p.rotation.z = x * (0.25 + Math.sin(t * 41 + zo * 20) * 0.6);
    ab.rotation.x = 0.12 + Math.sin(t * 2.6) * 0.1;
  });
  return { root, bones: b, height: 1.75, radius: 0.45, headY: 1.62, updaters: up };
}

// m2_bosluk_ruhu — hooded void wraith: tattered translucent cloak, faceless void hood with eye slits, orb hands, orbiting motes.
function buildWraith(spec, kit) {
  const C = spec.colors, root = new THREE.Group(), up = [];
  const cloak = kit.mat(C.secondary, { metal: 0.1, rough: 0.8, opacity: 0.88, double: true, tex: 'fabric' }), dark = kit.mat(C.primary, { metal: 0.9, rough: 0.15 });
  const glow = kit.mat(C.glow, { glow: true, ei: 2.4 }), acc = kit.mat(C.accent, { glow: true, ei: 1.5 }), haze = kit.mat(C.accent, { glow: true, ei: 0.8, opacity: 0.25, double: true });
  const { b, v } = skeleton(root, {
    hips: [0, 1.15, 0], spine: [0, 0.12, 0], chest: [0, 0.2, 0], neck: [0, 0.3, 0.02], head: [0, 0.06, 0.02],
    shL: [0.2, 0.22, 0], elL: [0, -0.28, 0.04], handL: [0, -0.26, 0.05], shR: [-0.2, 0.22, 0], elR: [0, -0.28, 0.04], handR: [0, -0.26, 0.05],
    legL: [0.08, -0.05, 0], knL: [0, -0.25, -0.05], footL: [0, -0.22, -0.06], legR: [-0.08, -0.05, 0], knR: [0, -0.25, -0.05], footR: [0, -0.22, -0.06],
  });
  M(b.spine, G.cone(HI() ? 12 : 10), cloak, [0, -0.32, 0], [0.34, 1.0, 0.3]);
  // v3: second, darker under-robe and a shoulder mantle break the single-cone outline
  const under = HI() ? kit.mat('#07040d', { rough: 0.9, opacity: 0.92, double: true }) : cloak;
  if (HI()) { M(b.spine, G.cone(10), under, [0, -0.42, -0.02], [0.4, 0.82, 0.34]); M(b.chest, G.dome(), cloak, [0, 0.14, 0], [0.33, 0.2, 0.27]); }
  const tatters = [], nT = HI() ? 9 : 7;
  for (let i = 0; i < nT; i++) { const a = i / nT * Math.PI * 2; const p = piv(b.spine, 'tatter' + i, [Math.sin(a) * 0.3, -0.8, Math.cos(a) * 0.27]);
    M(p, G.cone(4), i % 2 ? under : cloak, [0, -0.15, 0], [0.08, 0.32 + (i % 3) * 0.04, 0.035], [Math.PI, a, 0]); tatters.push(p); }
  M(b.spine, G.cone(8), haze, [0, -0.6, 0], [0.42, 0.9, 0.42], [Math.PI, 0, 0]);
  M(b.chest, G.sph(), cloak, [0, 0.12, 0], [0.24, 0.16, 0.17]);
  M(b.chest, G.oct(), acc, [0, 0.12, 0.16], [0.04, 0.07, 0.02]);
  M(b.head, G.sph(), cloak, [0, 0.1, -0.01], [0.15, 0.17, 0.16]);
  M(b.head, G.cone(6), cloak, [0, 0.22, -0.12], [0.08, 0.2, 0.08], [-0.9, 0, 0]);
  M(b.head, G.sph(), dark, [0, 0.07, 0.07], [0.1, 0.12, 0.08]);
  for (const sd of ['L', 'R']) { const x = sideX(sd); M(b.head, G.box(), glow, [x * 0.04, 0.1, 0.145], [0.045, 0.012, 0.01], [0, 0, x * -0.2]); }
  for (const sd of ['L', 'R']) {
    const x = sideX(sd);
    seg(v['arm' + sd], [0, 0, 0], [0, -0.28, 0.04], 0.06, cloak, 0.7);
    seg(b['el' + sd], [0, 0, 0], [0, -0.24, 0.05], 0.035, dark, 0.6);
    M(b['hand' + sd], G.ico(1), acc, [0, -0.05, 0.02], 0.07);
    M(b['hand' + sd], G.ico(0), haze, [0, -0.05, 0.02], 0.12);
    if (HI()) for (let i = 0; i < 3; i++) M(b['hand' + sd], G.claw(), dark, [(i - 1) * 0.035, -0.12, 0.03], [0.014, 0.16 - Math.abs(i - 1) * 0.03, 0.014], [0.3, 0, Math.PI + (i - 1) * 0.25]);
    seg(v['leg' + sd], [0, 0, 0], [0, -0.25, -0.05], 0.05, haze, 0.5);
    seg(b['kn' + sd], [0, 0, 0], [0, -0.22, -0.06], 0.03, haze, 0.3);
    void x;
  }
  const motes = piv(b.chest, 'motes', [0, 0.05, 0]);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; M(motes, G.ico(0), glow, [Math.cos(a) * 0.45, Math.sin(i * 1.9) * 0.15, Math.sin(a) * 0.45], 0.025 + (i % 2) * 0.015); }
  up.push((dt, t) => {
    motes.rotation.y += dt * 1.6;
    for (let i = 0; i < tatters.length; i++) { tatters[i].rotation.x = Math.sin(t * 3 + i) * 0.25; tatters[i].rotation.z = Math.cos(t * 2.4 + i * 1.3) * 0.15; }
    glow.emissiveIntensity = 2 + Math.sin(t * 4) * 0.6;
  });
  return { root, bones: b, height: 2.15, radius: 0.45, headY: 1.95, updaters: up };
}

// shared: 6-legged insect legs. arm bones = front pair, leg bones = hind pair, middle pair static on `mid` bone.
function insectLegs(b, v, mat, tipMat, mids, r = 0.05) {
  for (const sd of ['L', 'R']) {
    const x = sideX(sd);
    const chains = [];
    if (mids.arm) chains.push([v['arm' + sd], b['el' + sd], b['hand' + sd], mids.arm[0], mids.arm[1]]);
    if (mids.leg) chains.push([v['leg' + sd], b['kn' + sd], b['foot' + sd], mids.leg[0], mids.leg[1]]);
    for (const [pv, jb, end, a, e] of chains) {
      seg(pv, [0, 0, 0], [x * a[0], a[1], a[2]], r, mat, 0.8);
      M(jb, G.sph(0), tipMat, [0, 0, 0], r * 0.95);
      seg(jb, [0, 0, 0], [x * e[0], e[1], e[2]], r * 0.8, mat, 0.45);
      M(end, G.cone(5), tipMat, [0, 0.02, 0], [r * 0.6, r * 1.8, r * 0.6], [Math.PI, 0, 0]);
    }
    if (mids.mid) {
      const [bone, p0, p1, p2] = mids.mid;
      seg(bone, [x * p0[0], p0[1], p0[2]], [x * p1[0], p1[1], p1[2]], r * 0.9, mat, 0.8);
      M(bone, G.sph(0), tipMat, [x * p1[0], p1[1], p1[2]], r * 0.85);
      seg(bone, [x * p1[0], p1[1], p1[2]], [x * p2[0], p2[1], p2[2]], r * 0.75, mat, 0.45);
    }
  }
}

// m2_siskin_kese — small bug carrying a huge pulsing gas sack.
function buildBloater(spec, kit) {
  const C = spec.colors, root = new THREE.Group(), up = [];
  const shell = kit.mat(C.primary, { metal: 0.35, rough: 0.4, tex: 'scales', ns: 0.3 }), shell2 = kit.mat(C.secondary, { metal: 0.25, rough: 0.6, tex: 'leather' }), legM = kit.mat(C.skin, { metal: 0.2, rough: 0.6 });
  const acc = kit.mat(C.accent, { metal: 0.3, rough: 0.4 }), sackM = kit.mat(C.glow, { glow: true, ei: 0.7, opacity: 0.82 }), eyeM = kit.mat('#ff3a1a', { glow: true, ei: 2 });
  const { b, v } = skeleton(root, {
    hips: [0, 0.45, -0.1], spine: [0, 0.02, 0.12], chest: [0, 0, 0.14], neck: [0, 0, 0.13], head: [0, -0.02, 0.05],
    shL: [0.15, -0.02, 0.05], shR: [-0.15, -0.02, 0.05], legL: [0.15, -0.02, -0.06], legR: [-0.15, -0.02, -0.06],
    elL: [0.22, 0.08, 0.12], elR: [-0.22, 0.08, 0.12], handL: [0.06, -0.45, 0.06], handR: [-0.06, -0.45, 0.06],
    knL: [0.22, 0.08, -0.1], knR: [-0.22, 0.08, -0.1], footL: [0.06, -0.45, -0.05], footR: [-0.06, -0.45, -0.05],
  });
  M(b.hips, G.sph(), shell, [0, 0.03, -0.08], [0.28, 0.15, 0.34]);
  const sack = piv(b.hips, 'sack', [0, 0.32, -0.12]);
  M(sack, G.sph(), sackM, [0, 0, 0], [0.4, 0.36, 0.4]);
  for (let i = 0; i < 3; i++) M(sack, G.tor(0.035, 28), shell2, [0, 0, 0], [0.405, 0.405, 0.405], [Math.PI / 2 + (i - 1) * 0.55, i * 1.1, 0]);
  M(sack, G.cone(6), acc, [0, 0.38, 0], [0.05, 0.1, 0.05]);
  M(b.spine, G.sph(), shell2, [0, 0, 0.02], [0.16, 0.12, 0.15]);
  M(b.chest, G.sph(), shell, [0, 0, 0.03], [0.15, 0.12, 0.14]);
  M(b.head, G.sph(), shell2, [0, 0, 0.05], [0.12, 0.1, 0.12]);
  for (const sd of ['L', 'R']) { const x = sideX(sd); M(b.head, G.sph(0), eyeM, [x * 0.06, 0.04, 0.13], 0.03);
    M(b.head, G.cone(4), acc, [x * 0.045, -0.05, 0.17], [0.022, 0.1, 0.022], [Math.PI / 2 - 0.3, x * 0.5, 0]); }
  insectLegs(b, v, legM, acc, { arm: [[0.22, 0.08, 0.12], [0.06, -0.45, 0.06]], leg: [[0.22, 0.08, -0.1], [0.06, -0.45, -0.05]],
    mid: [b.spine, [0.12, -0.03, 0], [0.34, 0.06, 0.02], [0.42, -0.44, 0.04]] }, 0.04);
  up.push((dt, t) => {
    const k = 1 + Math.sin(t * 5.5) * 0.06 + Math.max(0, Math.sin(t * 1.3)) * 0.04;
    sack.scale.set(k, 2 - k * 0.98, k); sackM.emissiveIntensity = 0.6 + Math.max(0, Math.sin(t * 5.5)) * 0.9;
  });
  return { root, bones: b, height: 1.25, radius: 0.5, headY: 0.6, updaters: up };
}

// m2_asit_tukuren — upright insect with raptor forelimbs, long jaw and glowing acid throat sacs.
function buildSpitter(spec, kit) {
  const C = spec.colors, root = new THREE.Group(), up = [];
  const shell = kit.mat(C.primary, { metal: 0.35, rough: 0.35, tex: 'scales', ns: 0.3 }), shell2 = kit.mat(C.secondary, { metal: 0.3, rough: 0.45, tex: 'scales', ns: 0.3 }), legM = kit.mat(C.skin, { metal: 0.2, rough: 0.6 });
  const acc = kit.mat(C.accent, { metal: 0.4, rough: 0.35 }), acid = kit.mat(C.glow, { glow: true, ei: 1.6, opacity: 0.85 });
  const { b, v } = skeleton(root, {
    hips: [0, 0.6, -0.12], spine: [0, 0.12, 0.1], chest: [0, 0.14, 0.08], neck: [0, 0.14, 0.08], head: [0, 0.06, 0.06],
    shL: [0.13, 0.02, 0.06], shR: [-0.13, 0.02, 0.06], elL: [0.12, -0.18, 0.12], elR: [-0.12, -0.18, 0.12], handL: [0.02, -0.04, 0.24], handR: [-0.02, -0.04, 0.24],
    legL: [0.17, -0.02, -0.08], legR: [-0.17, -0.02, -0.08], knL: [0.26, 0.1, -0.1], knR: [-0.26, 0.1, -0.1], footL: [0.08, -0.62, -0.04], footR: [-0.08, -0.62, -0.04],
  });
  M(b.hips, G.sph(), shell, [0, 0.02, -0.25], [0.26, 0.2, 0.34]);
  M(b.hips, G.sph(), shell2, [0, 0.1, -0.25], [0.2, 0.13, 0.28]);
  for (let i = 0; i < 4; i++) M(b.hips, G.cone(5), acc, [0, 0.18 - i * 0.02, -0.1 - i * 0.12], [0.03, 0.13, 0.03], [-0.6 - i * 0.15, 0, 0]);
  M(b.spine, G.sph(), shell2, [0, 0.02, 0], [0.17, 0.16, 0.17]);
  M(b.chest, G.sph(), shell, [0, 0.04, 0], [0.18, 0.17, 0.16]);
  const sacs = [];
  for (const sd of ['L', 'R']) sacs.push(dyn(M(b.chest, G.sph(), acid, [sideX(sd) * 0.075, 0.12, 0.12], [0.08, 0.09, 0.08])));
  M(b.head, G.sph(), shell2, [0, 0.02, 0.06], [0.13, 0.11, 0.2]);
  for (let i = 0; i < 3; i++) { const f = M(b.head, G.box(), acc, [(i - 1) * 0.07, 0.12, -0.08], [0.03, 0.18, 0.012]); f.rotation.set(-0.5, 0, (i - 1) * 0.35); }
  const drip = dyn(M(b.head, G.sph(0), acid, [0, -0.08, 0.2], 0.03));
  for (const sd of ['L', 'R']) { const x = sideX(sd); M(b.head, G.sph(0), acid, [x * 0.08, 0.06, 0.16], 0.032);
    M(b.head, G.cone(4), acc, [x * 0.05, -0.06, 0.24], [0.025, 0.12, 0.025], [Math.PI / 2 + 0.3, x * 0.35, 0]); }
  // raptor forelimbs
  for (const sd of ['L', 'R']) {
    const x = sideX(sd);
    seg(v['arm' + sd], [0, 0, 0], [x * 0.12, -0.18, 0.12], 0.04, legM, 0.8); M(b['el' + sd], G.sph(0), acc, [0, 0, 0], 0.04);
    seg(b['el' + sd], [0, 0, 0], [x * 0.02, -0.04, 0.24], 0.03, legM, 0.7);
    M(b['hand' + sd], G.cone(4), acc, [0, -0.04, 0.06], [0.025, 0.2, 0.012], [Math.PI / 2 + 0.6, 0, 0]);
  }
  insectLegs(b, v, legM, acc, { arm: null, leg: [[0.26, 0.1, -0.1], [0.08, -0.62, -0.04]], mid: [b.spine, [0.12, -0.04, 0], [0.38, 0.04, 0.05], [0.48, -0.7, 0.1]] }, 0.04);
  up.push((dt, t) => {
    const k = 1 + Math.max(0, Math.sin(t * 4)) * 0.18; for (const s of sacs) s.scale.set(0.08 * k, 0.09 * k, 0.08 * k);
    const ph = (t * 0.9) % 1; drip.position.y = -0.08 - ph * 0.35; drip.scale.setScalar(0.03 * (1 - ph * 0.6));
  });
  return { root, bones: b, height: 1.27, radius: 0.5, headY: 1.05, updaters: up };
}

// e2_kovan_muhafizi — huge rhinoceros beetle with split elytra, glowing seam and a curved horn.
function buildBeetleTank(spec, kit) {
  const C = spec.colors, root = new THREE.Group(), up = [];
  const shell = kit.mat(C.primary, { metal: 0.55, rough: 0.25, tex: 'scales', ns: 0.3 }), shell2 = kit.mat(C.secondary, { metal: 0.4, rough: 0.35, tex: 'scales', ns: 0.3 }), legM = kit.mat(C.skin, { metal: 0.3, rough: 0.5, tex: 'leather' });
  const acc = kit.mat(C.accent, { metal: 0.5, rough: 0.3 }), glow = kit.mat(C.glow, { glow: true, ei: 2 });
  const { b, v } = skeleton(root, {
    hips: [0, 0.75, -0.2], spine: [0, 0.02, 0.25], chest: [0, 0, 0.25], neck: [0, 0, 0.24], head: [0, -0.05, 0.1],
    shL: [0.3, -0.08, 0.05], shR: [-0.3, -0.08, 0.05], elL: [0.3, 0.15, 0.15], elR: [-0.3, 0.15, 0.15], handL: [0.1, -0.8, 0.12], handR: [-0.1, -0.8, 0.12],
    legL: [0.28, -0.08, -0.1], legR: [-0.28, -0.08, -0.1], knL: [0.32, 0.15, -0.15], knR: [-0.32, 0.15, -0.15], footL: [0.1, -0.78, -0.08], footR: [-0.1, -0.78, -0.08],
  });
  M(b.hips, G.sph(), legM, [0, -0.02, -0.05], [0.4, 0.2, 0.6]);
  const ely = [];
  for (const sd of ['L', 'R']) { const x = sideX(sd); const p = piv(b.hips, 'elytron' + sd, [x * 0.02, 0.12, 0.25]);
    M(p, G.sph(), shell, [x * 0.2, 0.06, -0.32], [0.24, 0.3, 0.66]);
    if (HI()) for (let i = 0; i < 3; i++) M(p, G.box(), shell2, [x * (0.12 + i * 0.07), 0.3 - i * 0.07, -0.32], [0.018, 0.02, 0.95 - i * 0.18], [0, 0, x * (0.3 + i * 0.35)]);
    ely.push([p, x]); }
  M(b.hips, G.box(), glow, [0, 0.46, -0.06], [0.02, 0.02, 1.05]);
  for (let i = 0; i < 4; i++) M(b.hips, G.sph(0), glow, [0, 0.42 - i * 0.03, -0.3 - i * 0.14], 0.04);
  M(b.spine, G.sph(), shell2, [0, 0, -0.02], [0.3, 0.22, 0.2]);
  M(b.chest, G.sph(), shell, [0, 0.08, 0.02], [0.38, 0.28, 0.3]);
  for (const sd of ['L', 'R']) M(b.chest, G.cone(5), acc, [sideX(sd) * 0.17, 0.3, 0.14], [0.05, 0.22, 0.05], [0.6, 0, sideX(sd) * -0.3]);
  M(b.head, G.sph(), shell2, [0, 0, 0.08], [0.22, 0.16, 0.2]);
  const horn = piv(b.head, 'horn', [0, 0.06, 0.22]);
  seg(horn, [0, 0, 0], [0, 0.2, 0.25], 0.07, acc, 0.65);
  seg(horn, [0, 0.2, 0.25], [0, 0.48, 0.3], 0.045, acc, 0.4);
  const tip = dyn(M(horn, G.cone(6), glow, [0, 0.52, 0.3], [0.02, 0.1, 0.02]));
  for (const sd of ['L', 'R']) M(b.head, G.sph(0), glow, [sideX(sd) * 0.13, 0.04, 0.2], 0.035);
  if (MED()) for (const x of [-1, 1]) M(b.chest, G.claw(), acc, [x * 0.22, 0.18, 0.2], [0.04, 0.28, 0.05], [0.9, 0, x * -0.5]);
  insectLegs(b, v, legM, acc, { arm: [[0.3, 0.15, 0.15], [0.1, -0.8, 0.12]], leg: [[0.32, 0.15, -0.15], [0.1, -0.78, -0.08]],
    mid: [b.spine, [0.26, -0.1, 0], [0.6, 0.08, 0.02], [0.72, -0.74, 0.05]] }, 0.075);
  up.push((dt, t) => {
    const k = Math.sin(t * 1.4);
    for (const [p, x] of ely) p.rotation.z = x * (0.02 + Math.max(0, k) * 0.04);
    glow.emissiveIntensity = 1.6 + Math.sin(t * 3) * 0.6; tip.scale.y = 0.1 * (1 + Math.max(0, Math.sin(t * 3)) * 0.3);
  });
  return { root, bones: b, height: 1.36, radius: 0.85, headY: 0.8, updaters: up };
}

// e2_hurda_mekanik — two-legged scrap walker: cockpit with a gang pilot, claw arm, spinning gatling arm, smokestacks.
function buildScrapMech(spec, kit) {
  const C = spec.colors, root = new THREE.Group(), up = [];
  const plate = kit.mat(C.primary, { metal: 0.6, rough: 0.6, flat: true, tex: 'metalPanel', ns: 0.5 }), dark = kit.mat(C.secondary, { metal: 0.8, rough: 0.4, tex: 'metal' });
  const paint = kit.mat(C.accent, { metal: 0.3, rough: 0.6 }), skin = kit.mat(C.skin, { metal: 0, rough: 0.7 });
  const glow = kit.mat(C.glow, { glow: true, ei: 2 }), glass = kit.mat('#9fe8ff', { metal: 0.2, rough: 0.1, opacity: 0.35 }), smokeM = kit.mat('#3a3a3a', { rough: 1, opacity: 0.5 });
  const { b, v } = skeleton(root, {
    hips: [0, 1.25, 0], spine: [0, 0.1, 0], chest: [0, 0.22, 0], neck: [0, 0.4, 0.12], head: [0, 0.05, 0],
    shL: [0.5, 0.15, 0], shR: [-0.5, 0.15, 0], elL: [0.04, -0.36, 0.05], elR: [-0.04, -0.36, 0.05], handL: [0, -0.34, 0.08], handR: [0, -0.34, 0.08],
    legL: [0.28, -0.06, 0], legR: [-0.28, -0.06, 0], knL: [0, -0.55, 0.2], knR: [0, -0.55, 0.2], footL: [0, -0.64, -0.17], footR: [0, -0.64, -0.17],
  });
  M(b.hips, G.box(), dark, [0, 0, 0], [0.52, 0.2, 0.38]);
  M(b.spine, G.box(), plate, [0, 0.32, 0], [0.86, 0.6, 0.7]);
  M(b.spine, G.box(), paint, [0.2, 0.32, 0.355], [0.18, 0.5, 0.02]);
  M(b.spine, G.box(), paint, [-0.36, 0.5, 0.2], [0.16, 0.1, 0.32]);
  M(b.spine, G.box(), dark, [0, 0.02, 0], [0.92, 0.08, 0.74]);
  for (let i = 0; i < 6; i++) M(b.spine, G.cyl(1, 6), dark, [(i % 3 - 1) * 0.3, 0.12 + Math.floor(i / 3) * 0.38, 0.36], [0.02, 0.012, 0.02], [Math.PI / 2, 0, 0]);
  // cockpit: pilot behind glass
  M(b.chest, G.box(), glass, [0, 0.28, 0.36], [0.5, 0.24, 0.02]);
  M(b.chest, G.sph(), skin, [0, 0.26, 0.2], [0.1, 0.11, 0.1]);
  M(b.chest, G.sph(), paint, [0, 0.33, 0.2], [0.105, 0.06, 0.105]);
  M(b.chest, G.box(), paint, [0, 0.31, 0.3], [0.12, 0.012, 0.1]);
  M(b.chest, G.box(), glow, [0, 0.25, 0.29], [0.13, 0.03, 0.02]);
  // sensor head (lamp) on top
  M(b.head, G.box(), dark, [0, 0.02, 0], [0.18, 0.1, 0.16]);
  const lamp = dyn(M(b.head, G.cyl(1, 10), glow, [0, 0.02, 0.09], [0.05, 0.02, 0.05], [Math.PI / 2, 0, 0]));
  // smokestacks
  const puffs = [];
  for (const sd of ['L', 'R']) {
    const x = sideX(sd);
    seg(b.spine, [x * 0.25, 0.5, -0.3], [x * 0.28, 1.0, -0.38], 0.06, dark);
    M(b.spine, G.cyl(1, 8), glow, [x * 0.28, 1.0, -0.38], [0.05, 0.02, 0.05]);
    for (let i = 0; i < 2; i++) { const p = dyn(M(b.spine, G.sph(0), smokeM, [x * 0.28, 1.1, -0.38], 0.08)); puffs.push([p, x, i]); }
  }
  // arms: L claw, R gatling
  let barrels = null;
  for (const sd of ['L', 'R']) {
    const x = sideX(sd);
    M(b['sh' + sd], G.sph(0), dark, [0, 0, 0], 0.13);
    seg(v['arm' + sd], [0, 0, 0], [x * 0.04, -0.36, 0.05], 0.09, plate, 0.85);
    M(b['el' + sd], G.sph(0), dark, [0, 0, 0], 0.09);
    seg(b['el' + sd], [0, 0, 0], [0, -0.34, 0.08], 0.08, plate, 0.9);
    if (sd === 'L') {
      M(b.handL, G.box(), dark, [0, -0.02, 0], [0.16, 0.08, 0.14]);
      for (const z of [0.05, -0.05]) { const c = M(b.handL, G.box(), paint, [0, -0.12, z], [0.05, 0.2, 0.03]); c.rotation.x = z > 0 ? -0.3 : 0.3; }
    } else {
      barrels = piv(b.handR, 'gatling', [0, -0.05, 0]);
      M(barrels, G.cyl(1, 10), dark, [0, -0.02, 0], [0.09, 0.08, 0.09]);
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; M(barrels, G.cyl(1, 6), plate, [Math.cos(a) * 0.05, -0.2, Math.sin(a) * 0.05], [0.018, 0.34, 0.018]); }
      M(barrels, G.tor(0.15, 16), glow, [0, -0.36, 0], [0.07, 0.07, 0.07], [Math.PI / 2, 0, 0]);
    }
    // digitigrade legs
    seg(v['leg' + sd], [0, 0, 0], [0, -0.55, 0.2], 0.1, plate, 0.8);
    M(b['kn' + sd], G.sph(0), dark, [0, 0, 0], 0.09);
    seg(b['kn' + sd], [0, 0, 0], [0, -0.64, -0.17], 0.07, dark, 0.8);
    seg(b['kn' + sd], [0, -0.05, -0.05], [0, -0.5, -0.12], 0.025, glow);
    M(b['foot' + sd], G.box(), plate, [0, -0.0, 0.08], [0.24, 0.07, 0.4]);
    for (let i = 0; i < 2; i++) M(b['foot' + sd], G.cone(4), dark, [(i - 0.5) * 0.12, 0.0, 0.3], [0.04, 0.1, 0.03], [Math.PI / 2, 0, 0]);
  }
  // v3 high: welded scrap armour (patch plates at odd angles, rivets, hazard stripes, cockpit cage, ram grille, antenna)
  if (HI()) {
    const rust = kit.mat('#6a3a1e', { metal: 0.5, rough: 0.85, tex: 'metal' }), hazard = kit.mat('#e8c22a', { metal: 0.2, rough: 0.6 }), black = kit.mat('#141414', { rough: 0.7 });
    M(b.spine, G.rbox(), rust, [-0.26, 0.42, 0.37], [0.3, 0.26, 0.04], [0.05, 0.1, 0.18]);
    M(b.spine, G.rbox(), plate, [0.44, 0.36, 0.05], [0.05, 0.42, 0.5], [0, 0, -0.08]);
    M(b.spine, G.rbox(), rust, [-0.45, 0.24, -0.05], [0.05, 0.3, 0.42], [0.12, 0, 0.06]);
    for (let i = 0; i < 5; i++) { M(b.spine, G.box(), i % 2 ? black : hazard, [-0.2 + i * 0.1, 0.04, 0.375], [0.1, 0.07, 0.012], [0, 0, 0.6]); }
    for (let i = 0; i < 8; i++) M(b.spine, G.sph(0), dark, [-0.38 + (i % 4) * 0.25, i < 4 ? 0.6 : 0.08, 0.36], 0.018);
    // cockpit cage bars + ram grille under it
    for (const x of [-0.18, 0, 0.18]) M(b.chest, G.box(), dark, [x, 0.28, 0.375], [0.022, 0.26, 0.025]);
    M(b.chest, G.box(), dark, [0, 0.41, 0.37], [0.54, 0.03, 0.05]);
    for (let i = 0; i < 4; i++) M(b.spine, G.box(), dark, [-0.15 + i * 0.1, -0.06, 0.4], [0.03, 0.12, 0.06]);
    // shoulder armour: heavy pauldron on the claw side, ammo drum on the gun side
    M(b.shL, G.dome(), rust, [0.02, 0.06, 0], [0.2, 0.15, 0.2], [0, 0, -0.35]);
    M(b.shL, G.cone(4), hazard, [0.08, 0.2, 0], [0.04, 0.12, 0.04], [0, 0, -0.4]);
    M(b.shR, G.cyl(1, 12), dark, [-0.04, 0.05, -0.12], [0.13, 0.16, 0.13], [0, 0, Math.PI / 2]);
    M(b.shR, G.cyl(1, 12), hazard, [-0.04, 0.05, -0.12], [0.135, 0.03, 0.135], [0, 0, Math.PI / 2]);
    // knee plates + antenna with a blinking tip
    for (const sd of ['L', 'R']) M(b['kn' + sd], G.rbox(), rust, [0, 0.02, 0.09], [0.16, 0.14, 0.05], [0.2, 0, 0]);
    seg(b.head, [0.07, 0.06, -0.05], [0.1, 0.42, -0.1], 0.008, dark, 0.6, 5);
    M(b.head, G.sph(0), glow, [0.1, 0.43, -0.1], 0.022);
  }
  up.push((dt, t) => {
    if (barrels) barrels.rotation.y += dt * 9;
    lamp.material.emissiveIntensity = 1.8 + Math.sin(t * 6) * 0.4;
    for (const [p, x, i] of puffs) { const ph = (t * 0.6 + i * 0.5) % 1; p.position.set(x * 0.28 + Math.sin(t + i) * 0.03, 1.05 + ph * 0.5, -0.38 - ph * 0.15); p.scale.setScalar(0.05 + ph * 0.1); }
  });
  return { root, bones: b, height: 2.45, radius: 0.9, headY: 2.15, updaters: up };
}

Object.assign(CUSTOM, { repair_drone: buildRepairDrone, raven: buildRaven, wasp: buildWasp, wraith: buildWraith, bloater: buildBloater,
  spitter: buildSpitter, beetle_tank: buildBeetleTank, scrap_mech: buildScrapMech });

/* ------------------------------------------------------------------ extras on humanoid bosses (work on any rig with standard bones) */
const EXTRAS = {
  b_golge_lordu(rig, kit, def) {
    const g = piv(rig.bones.chest || rig.root, 'shadowOrbs', [0, 0.2, 0]);
    const dm = kit.mat('#0a0612', { metal: 0.8, rough: 0.2 }), gm = kit.mat(def.model.colors.glow, { glow: true, ei: 2 });
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; const o = piv(g, 'orb' + i, [Math.cos(a) * 0.75, Math.sin(i * 2) * 0.15, Math.sin(a) * 0.75]);
      M(o, G.sph(0), dm, [0, 0, 0], 0.09); M(o, G.tor(0.15, 16), gm, [0, 0, 0], 0.11); }
    rig.updaters.push((dt, t) => { g.rotation.y += dt * 1.1; g.position.y = 0.2 + Math.sin(t * 1.5) * 0.05; });
  },
  b_zaman_bekcisi(rig, kit, def) {
    const g = piv(rig.root, 'timeRings', [0, (rig.height || 3) * 0.5, 0]);
    const gm = kit.mat(def.model.colors.glow, { glow: true, ei: 1.6 }), am = kit.mat(def.model.colors.accent, { metal: 0.9, rough: 0.25 });
    const rings = [];
    for (let i = 0; i < 3; i++) {
      const r = piv(g, 'ring' + i); r.rotation.set(Math.PI / 2 + (i - 1) * 0.3, 0, i * 0.6);
      M(r, G.tor(0.02, 48), i === 1 ? am : gm, [0, 0, 0], 0.9 + i * 0.18);
      for (let k = 0; k < 4; k++) { const a = k / 4 * Math.PI * 2; M(r, G.box(), am, [Math.cos(a) * (0.9 + i * 0.18), Math.sin(a) * (0.9 + i * 0.18), 0], [0.06, 0.06, 0.06]); }
      rings.push(r);
    }
    // floating hourglass above the head
    const hg = piv(rig.root, 'hourglass', [0, (rig.height || 3) + 0.25, 0]);
    M(hg, G.cone(8), gm, [0, 0.12, 0], [0.1, 0.22, 0.1], [Math.PI, 0, 0]); M(hg, G.cone(8), gm, [0, -0.12, 0], [0.1, 0.22, 0.1]);
    M(hg, G.cyl(1, 8), am, [0, 0.24, 0], [0.13, 0.03, 0.13]); M(hg, G.cyl(1, 8), am, [0, -0.24, 0], [0.13, 0.03, 0.13]);
    rig.updaters.push((dt, t) => { rings.forEach((r, i) => { r.rotation.z += dt * (0.5 + i * 0.3) * (i % 2 ? -1 : 1); }); hg.rotation.z = Math.sin(t) * 0.3; hg.rotation.y += dt; hg.position.y = (rig.height || 3) + 0.25 + Math.sin(t * 2) * 0.06; });
  },
  b_lav_titan(rig, kit, def) {
    const c = def.model.colors, rock = kit.mat(c.secondary, { rough: 0.95, flat: true }), lava = kit.mat(c.glow, { glow: true, ei: 2.4 });
    const embers = [];
    for (const sd of ['L', 'R']) {
      const sh = rig.bones['sh' + sd]; if (!sh) continue;
      const v = piv(sh, 'volcano' + sd, [0, 0.12, -0.05]);
      M(v, G.cyl(0.45, 7), rock, [0, 0.1, 0], [0.16, 0.24, 0.16], HI() ? [0.12, 0.4, -0.08] : null);
      M(v, G.cyl(1, 7), lava, [0, 0.225, 0], [0.075, 0.01, 0.075]);
      // v3 high: craggy boulders round the cone base + lava runs down its flank (reads as a volcano, not a lampshade)
      if (HI()) { M(v, G.dod(), rock, [0.07, 0.0, 0.03], [0.11, 0.09, 0.1], [0.4, 1, 0.2]); M(v, G.dod(), rock, [-0.06, 0.02, -0.05], [0.1, 0.08, 0.11], [1.1, 0.3, 0.6]);
        M(v, G.dod(), rock, [0.0, -0.01, 0.09], [0.09, 0.07, 0.08], [0.2, 2, 1]);
        seg(v, [0.02, 0.22, 0.05], [0.07, 0.04, 0.12], 0.014, lava, 0.7, 5); seg(v, [-0.04, 0.21, 0.04], [-0.1, 0.05, 0.08], 0.012, lava, 0.6, 5); }
      for (let i = 0; i < 3; i++) { const e = dyn(M(v, G.ico(0), lava, [0, 0.3 + i * 0.12, 0], 0.03)); embers.push([e, i]); }
      v.userData.xg = 1; // static rock/lava meshes merge per material (embers are dyn)
    }
    for (const sd of ['L', 'R']) { const h = rig.bones['hand' + sd]; if (h) M(h, G.ico(0), lava, [0, -0.05, 0], 0.075); }
    rig.updaters.push((dt, t) => { for (const [e, i] of embers) { const ph = (t * 0.8 + i / 3) % 1; e.position.y = 0.25 + ph * 0.45; e.position.x = Math.sin(t * 3 + i) * 0.04; e.scale.setScalar(0.035 * (1 - ph) + 0.005); } });
  },
  b_robot_imparator(rig, kit, def) {
    const c = def.model.colors, hull = kit.mat(c.primary, { metal: 0.85, rough: 0.3 }), gm = kit.mat(c.glow, { glow: true, ei: 2 }), au = kit.mat(c.accent, { metal: 0.9, rough: 0.25 });
    const g = piv(rig.root, 'shieldDrones', [0, (rig.height || 3) * 0.55, 0]);
    for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; const d = piv(g, 'sdrone' + i, [Math.cos(a) * 0.85, 0, Math.sin(a) * 0.85]);
      M(d, G.box(), hull, [0, 0, 0], [0.12, 0.2, 0.05]); M(d, G.box(), gm, [0, 0.03, 0.03], [0.07, 0.03, 0.01]); M(d, G.box(), au, [0, -0.11, 0], [0.13, 0.02, 0.06]); d.rotation.y = -a + Math.PI / 2; }
    const ring = M(rig.bones.chest || rig.root, G.tor(0.08, 32), gm, [0, 0.25, -0.22], 0.2);
    rig.updaters.push((dt, t) => { g.rotation.y += dt * 0.9; g.position.y = (rig.height || 3) * 0.55 + Math.sin(t * 1.3) * 0.05; ring.rotation.z += dt * 2; });
  },
};

/* ------------------------------------------------------------------ v2 extras for humanoid enemies (custom geometry on standard bones) */
// Extras are modelled in humanoid "reference units" (≈ metres on the 1.85 m figure). On humanoid.js rigs the bones already live
// under rig.scaler; on the fallback rig (no scaler) the extra group is scaled by height/1.8 so it still fits.
function xg(rig, bone, name, p = [0, 0, 0]) {
  const k = rig.scaler ? 1 : (rig.height || 1.8) / 1.8;
  const g = piv(bone || rig.root, name, [p[0] * k, p[1] * k, p[2] * k]);
  g.scale.setScalar(k); if (DRESSING) g.userData.xg = 1;
  return g;
}
const dimsOf = (rig) => ({ chestD: rig.dims?.chestD ?? 0.14, chestW: rig.dims?.chestW ?? 0.21, headR: rig.dims?.headR ?? 0.115, headC: rig.dims?.headCenter ?? 0.105 });
const colOf = (def, k) => def.model?.colors?.[k] || '#888888';

const EXTRAS2 = {
  m2_kalkan_birimi(rig, kit, def) {
    const g = xg(rig, rig.bones.elL, 'towerShield', [0.05, -0.14, 0.11]);
    const plate = kit.mat(colOf(def, 'primary'), { metal: 0.8, rough: 0.35 }), rim = kit.mat(colOf(def, 'accent'), { metal: 0.6, rough: 0.4 });
    const gm = kit.mat(colOf(def, 'glow'), { glow: true, ei: 2 }), dark = kit.mat(colOf(def, 'secondary'), { metal: 0.7, rough: 0.4 });
    M(g, G.box(), plate, [0, 0, 0], [0.44, 0.78, 0.05]);
    M(g, G.box(), rim, [0, 0.39, 0.01], [0.48, 0.04, 0.07]); M(g, G.box(), rim, [0, -0.39, 0.01], [0.48, 0.04, 0.07]);
    M(g, G.box(), rim, [0.22, 0, 0.01], [0.04, 0.8, 0.07]); M(g, G.box(), rim, [-0.22, 0, 0.01], [0.04, 0.8, 0.07]);
    M(g, G.box(), dark, [0, 0.22, 0.03], [0.3, 0.05, 0.02]);
    const strip = M(g, G.box(), gm, [0, 0.22, 0.042], [0.24, 0.018, 0.01]);
    for (let i = 0; i < 3; i++) M(g, G.box(), rim, [-0.1 + i * 0.1, -0.2, 0.03], [0.04, 0.22, 0.01], [0, 0, 0.6]);
    rig.updaters.push((dt, t) => { strip.scale.x = 0.24 * (0.7 + 0.3 * Math.abs(Math.sin(t * 2.2))); });
  },
  m2_kivilcim_topcusu(rig, kit, def) {
    const D = dimsOf(rig), g = xg(rig, rig.bones.chest, 'teslaCoil', [0, 0.36, -D.chestD - 0.12]);
    const dark = kit.mat(colOf(def, 'secondary'), { metal: 0.8, rough: 0.35 }), cu = kit.mat('#c87a3a', { metal: 0.9, rough: 0.3 });
    const gm = kit.mat(colOf(def, 'glow'), { glow: true, ei: 2.4 }), arc = kit.mat(colOf(def, 'glow'), { glow: true, ei: 2.6, opacity: 0.6 });
    M(g, G.cyl(1, 10), dark, [0, 0, 0], [0.06, 0.08, 0.06]);
    for (let i = 0; i < 4; i++) M(g, G.cyl(1, 10), cu, [0, 0.06 + i * 0.045, 0], [0.04, 0.03, 0.04]);
    M(g, G.tor(0.25, 20), dark, [0, 0.26, 0], [0.09, 0.09, 0.09], [Math.PI / 2, 0, 0]);
    const top = M(g, G.sph(), gm, [0, 0.3, 0], 0.05);
    const ring = M(g, G.tor(0.05, 24), arc, [0, 0.3, 0], 0.14, [Math.PI / 2, 0, 0]);
    rig.updaters.push((dt, t) => { const f = Math.sin(t * 23) * Math.sin(t * 7.3); ring.scale.setScalar(0.12 + Math.abs(f) * 0.06); ring.rotation.z += dt * 6; top.scale.setScalar(0.045 + Math.abs(f) * 0.015); });
  },
  m2_golge_rahibi(rig, kit, def) {
    const g = piv(rig.root, 'candles', [0, (rig.height || 1.9) * 0.52, 0]);
    const wax = kit.mat('#16101e', { rough: 0.8 }), flame = kit.mat(colOf(def, 'glow'), { glow: true, ei: 2.6 });
    const flames = [];
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const c = piv(g, 'candle' + i, [Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62]);
      M(c, G.cyl(1, 8), wax, [0, 0, 0], [0.04, 0.2, 0.04]); M(c, G.tor(0.3, 12), wax, [0, -0.08, 0], [0.05, 0.05, 0.05], [Math.PI / 2, 0, 0]);
      flames.push(M(c, G.cone(6), flame, [0, 0.15, 0], [0.025, 0.08, 0.025])); }
    rig.updaters.push((dt, t) => { g.rotation.y += dt * 0.9; g.position.y = (rig.height || 1.9) * 0.52 + Math.sin(t * 1.6) * 0.05;
      flames.forEach((f, i) => { f.scale.y = 0.08 * (0.8 + 0.3 * Math.abs(Math.sin(t * 9 + i * 2))); }); });
  },
  m2_golge_suikastci(rig, kit, def) {
    const D = dimsOf(rig), g = xg(rig, rig.bones.chest, 'shadowWisps', [0, 0.3, -D.chestD]);
    const sm = kit.mat(colOf(def, 'glow'), { glow: true, ei: 0.9, opacity: 0.35, double: true }), dm = kit.mat('#07050b', { rough: 0.9, opacity: 0.7, double: true });
    const w = [];
    for (let i = 0; i < 3; i++) { const p = piv(g, 'wisp' + i, [(i - 1) * 0.1, 0, 0]);
      M(p, G.cone(5), i === 1 ? sm : dm, [0, -0.25, -0.12], [0.06, 0.6, 0.03], [Math.PI - 0.5, 0, 0]); w.push(p); }
    rig.updaters.push((dt, t) => { w.forEach((p, i) => { p.rotation.x = Math.sin(t * 3.2 + i * 1.7) * 0.25; p.rotation.z = Math.sin(t * 2.1 + i) * 0.15; }); });
  },
  m2_saat_nobetcisi(rig, kit, def) {
    const g = xg(rig, rig.bones.elL, 'clockShield', [0.04, -0.15, 0.1]);
    const bronze = kit.mat(colOf(def, 'accent'), { metal: 0.85, rough: 0.3 }), face = kit.mat('#2a2116', { metal: 0.3, rough: 0.6 }), gm = kit.mat(colOf(def, 'glow'), { glow: true, ei: 2 });
    M(g, G.cyl(1, 24), face, [0, 0, 0], [0.3, 0.04, 0.3], [Math.PI / 2, 0, 0]);
    M(g, G.tor(0.12, 32), bronze, [0, 0, 0.02], 0.3);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; M(g, G.box(), i % 3 ? bronze : gm, [Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0.025], [0.025, 0.06, 0.01], [0, 0, a + Math.PI / 2]); }
    const hm = piv(g, 'hourHand', [0, 0, 0.03]), mm = piv(g, 'minHand', [0, 0, 0.035]);
    M(hm, G.box(), gm, [0, 0.07, 0], [0.025, 0.14, 0.01]); M(mm, G.box(), bronze, [0, 0.1, 0], [0.018, 0.2, 0.01]);
    M(g, G.sph(0), gm, [0, 0, 0.04], 0.03);
    rig.updaters.push((dt) => { mm.rotation.z -= dt * 1.2; hm.rotation.z -= dt * 0.1; });
  },
  m2_kum_okcusu(rig, kit, def) {
    const g = xg(rig, rig.bones.chest, 'hourglass', [-0.3, 0.6, -0.08]);
    const gm = kit.mat(colOf(def, 'glow'), { glow: true, ei: 1.8, opacity: 0.8 }), bronze = kit.mat(colOf(def, 'accent'), { metal: 0.85, rough: 0.3 });
    M(g, G.cone(8), gm, [0, 0.06, 0], [0.05, 0.11, 0.05], [Math.PI, 0, 0]); M(g, G.cone(8), gm, [0, -0.06, 0], [0.05, 0.11, 0.05]);
    M(g, G.cyl(1, 8), bronze, [0, 0.12, 0], [0.065, 0.015, 0.065]); M(g, G.cyl(1, 8), bronze, [0, -0.12, 0], [0.065, 0.015, 0.065]);
    const sand = piv(rig.bones.hips, 'sandRing'); const k = rig.scaler ? 1 : (rig.height || 1.8) / 1.8; sand.scale.setScalar(k);
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; M(sand, G.ico(0), gm, [Math.cos(a) * 0.32, Math.sin(i * 2.1) * 0.04, Math.sin(a) * 0.32], 0.018); }
    rig.updaters.push((dt, t) => { g.rotation.z = Math.sin(t * 1.3) * 0.4; g.position.y = 0.6 * k + Math.sin(t * 2) * 0.03 * k; sand.rotation.y += dt * 1.8; });
  },
  m2_hiclik_sifacisi(rig, kit, def) {
    const D = dimsOf(rig), g = xg(rig, rig.bones.chest, 'voidRing', [0, 0.26, -D.chestD - 0.18]);
    const gm = kit.mat(colOf(def, 'glow'), { glow: true, ei: 2 }), am = kit.mat(colOf(def, 'accent'), { glow: true, ei: 1.6 }), disc = kit.mat('#05020a', { metal: 0.9, rough: 0.1, opacity: 0.7, double: true });
    M(g, G.tor(0.06, 40), gm, [0, 0, 0], 0.38);
    M(g, G.cyl(1, 24), disc, [0, 0, -0.01], [0.34, 0.01, 0.34], [Math.PI / 2, 0, 0]);
    const orb = piv(g, 'motes');
    for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; M(orb, G.ico(0), am, [Math.cos(a) * 0.38, Math.sin(a) * 0.38, 0.02], 0.035); }
    rig.updaters.push((dt, t) => { orb.rotation.z += dt * 1.5; g.rotation.z = Math.sin(t * 0.7) * 0.15; });
  },
  m2_cete_kabadayisi(rig, kit, def) {
    const g = xg(rig, rig.bones.weaponR, 'spikedBat');
    const wood = kit.mat('#5a3a22', { rough: 0.8 }), nail = kit.mat('#c0c4cc', { metal: 0.9, rough: 0.3 }), tape = kit.mat(colOf(def, 'glow'), { rough: 0.6 });
    seg(g, [0, 0, -0.12], [0, 0, 0.82], 0.028, wood, 2.2, 8);
    M(g, G.cyl(1, 8), tape, [0, 0, -0.04], [0.033, 0.12, 0.033], [Math.PI / 2, 0, 0]);
    for (let i = 0; i < 10; i++) { const a = i * 2.4, z = 0.5 + (i % 5) * 0.06; const r = 0.03 + (z - 0.1) * 0.05;
      const n = M(g, G.cone(4), nail, [Math.cos(a) * r, Math.sin(a) * r, z], [0.008, 0.06, 0.008]); n.rotation.set(0, 0, a - Math.PI / 2); }
  },
  m2_cete_tetikcisi(rig, kit, def) {
    const D = dimsOf(rig);
    const hg = xg(rig, rig.bones.head, 'holoSight', [0.045, D.headC + 0.02, D.headR + 0.03]);
    const holo = kit.mat(colOf(def, 'glow'), { glow: true, ei: 2.2, opacity: 0.55, double: true });
    M(hg, G.box(), holo, [0, 0, 0], [0.06, 0.04, 0.004]); M(hg, G.tor(0.1, 16), holo, [0, 0, 0.002], 0.012);
    const bg = xg(rig, rig.bones.chest, 'neonBack', [0, 0.18, -D.chestD - 0.02]);
    const neon = kit.mat(colOf(def, 'secondary'), { glow: true, ei: 2 });
    M(bg, G.box(), neon, [0, 0, 0], [0.025, 0.3, 0.01], [0, 0, 0.6]); M(bg, G.box(), neon, [0, 0, 0], [0.025, 0.3, 0.01], [0, 0, -0.6]);
    rig.updaters.push((dt, t) => { holo.opacity = 0.4 + 0.25 * Math.abs(Math.sin(t * 3)); });
  },
  m2_patlayici_kurye(rig, kit, def) {
    const D = dimsOf(rig), g = xg(rig, rig.bones.chest, 'bombPack', [0, 0.16, -D.chestD - 0.16]);
    const red = kit.mat('#b01822', { rough: 0.5 }), tape = kit.mat('#2a2a2a', { rough: 0.9 }), led = kit.mat(colOf(def, 'glow'), { glow: true, ei: 2.5 });
    for (let i = 0; i < 3; i++) M(g, G.cyl(1, 10), red, [(i - 1) * 0.075, 0, i === 1 ? -0.03 : 0], [0.04, 0.28, 0.04]);
    M(g, G.box(), tape, [0, 0.06, 0], [0.24, 0.04, 0.1]); M(g, G.box(), tape, [0, -0.07, 0], [0.24, 0.04, 0.1]);
    const light = M(g, G.sph(0), led, [0, 0.06, 0.06], 0.022);
    seg(g, [0.075, 0.14, 0], [0.12, 0.28, -0.04], 0.006, tape);
    rig.updaters.push((dt, t) => { const on = (t * 2.5) % 1 < 0.3; light.scale.setScalar(on ? 0.028 : 0.012); });
  },
  e2_demir_yargic(rig, kit, def) {
    const g = xg(rig, rig.bones.weaponR, 'judgeHammer');
    const steel = kit.mat(colOf(def, 'primary'), { metal: 0.9, rough: 0.3 }), dark = kit.mat(colOf(def, 'secondary'), { metal: 0.8, rough: 0.4 });
    const gold = kit.mat(colOf(def, 'accent'), { metal: 0.9, rough: 0.25 }), gm = kit.mat(colOf(def, 'glow'), { glow: true, ei: 2.2 });
    seg(g, [0, 0, -0.25], [0, 0, 1.0], 0.035, dark);
    M(g, G.box(), steel, [0, 0, 1.1], [0.26, 0.46, 0.26]);
    M(g, G.box(), gold, [0, 0.24, 1.1], [0.3, 0.04, 0.3]); M(g, G.box(), gold, [0, -0.24, 1.1], [0.3, 0.04, 0.3]);
    const core = M(g, G.cyl(1, 12), gm, [0, 0, 1.1], [0.07, 0.28, 0.07], [0, 0, Math.PI / 2]);
    M(g, G.sph(0), gold, [0, 0, -0.27], 0.05);
    const D = dimsOf(rig), h = xg(rig, rig.bones.head, 'judgeCrest', [0, D.headC + D.headR * 1.05, -0.01]);
    M(h, G.box(), gm, [0, 0.05, 0], [0.025, 0.1, 0.26]); M(h, G.box(), gold, [0, 0.0, 0], [0.05, 0.03, 0.3]);
    rig.updaters.push((dt, t) => { core.scale.x = 0.07 * (1 + Math.max(0, Math.sin(t * 4)) * 0.4); core.scale.z = core.scale.x; });
  },
  e2_simsek_muhafizi(rig, kit, def) {
    const cu = kit.mat('#c87a3a', { metal: 0.9, rough: 0.3 }), dark = kit.mat(colOf(def, 'secondary'), { metal: 0.8, rough: 0.4 });
    const gm = kit.mat(colOf(def, 'glow'), { glow: true, ei: 2.5 }), arc = kit.mat(colOf(def, 'glow'), { glow: true, ei: 2.8, opacity: 0.55 });
    const tops = [];
    for (const sd of ['L', 'R']) {
      const g = xg(rig, rig.bones['sh' + sd], 'coil' + sd, [0, 0.1, -0.04]);
      M(g, G.cyl(1, 10), dark, [0, 0, 0], [0.05, 0.06, 0.05]);
      for (let i = 0; i < 4; i++) M(g, G.cyl(1, 10), cu, [0, 0.05 + i * 0.04, 0], [0.035, 0.025, 0.035]);
      M(g, G.tor(0.25, 20), dark, [0, 0.22, 0], [0.075, 0.075, 0.075], [Math.PI / 2, 0, 0]);
      tops.push(M(g, G.sph(), gm, [0, 0.26, 0], 0.045));
    }
    const D = dimsOf(rig), h = xg(rig, rig.bones.chest, 'stormHalo', [0, 0.52, -D.chestD - 0.08]);
    const halo = M(h, G.tor(0.04, 36), arc, [0, 0, 0], 0.26);
    rig.updaters.push((dt, t) => { const f = Math.abs(Math.sin(t * 19) * Math.sin(t * 5.7)); halo.rotation.z += dt * 4; halo.scale.setScalar(0.24 + f * 0.05);
      for (const s of tops) s.scale.setScalar(0.04 + f * 0.02); });
  },
  e2_tarikat_basrahibi(rig, kit, def) {
    const D = dimsOf(rig), g = xg(rig, rig.bones.head, 'shadowEyes', [0, D.headC, 0]);
    const lid = kit.mat('#0c0814', { metal: 0.6, rough: 0.3 }), eyeW = kit.mat(colOf(def, 'glow'), { glow: true, ei: 2.2 }), pup = kit.mat('#000000', { rough: 0.2 });
    const eyes = [];
    for (let i = 0; i < 3; i++) { const p = piv(g, 'eye' + i); const e = piv(p, 'eyeBall', [0.36, 0, 0]);
      M(e, G.sphS(), lid, [0, 0, 0], [0.07, 0.05, 0.07]); M(e, G.sphS(), eyeW, [0.03, 0, 0], [0.05, 0.035, 0.05]); M(e, G.sph(0), pup, [0.068, 0, 0], [0.012, 0.02, 0.02]);
      p.rotation.y = i / 3 * Math.PI * 2; eyes.push([p, e, i]); }
    rig.updaters.push((dt, t) => { for (const [p, e, i] of eyes) { p.rotation.y += dt * 0.7; e.position.y = Math.sin(t * 1.8 + i * 2) * 0.06; e.scale.y = Math.sin(t * 0.8 + i * 1.7) > 0.97 ? 0.2 : 1; } });
  },
  e2_cag_sovalyesi(rig, kit, def) {
    const g = xg(rig, rig.bones.elL, 'hexShield', [0.04, -0.15, 0.1]);
    const bronze = kit.mat(colOf(def, 'accent'), { metal: 0.85, rough: 0.28 }), dark = kit.mat(colOf(def, 'secondary'), { metal: 0.5, rough: 0.5 }), gm = kit.mat(colOf(def, 'glow'), { glow: true, ei: 2.2 });
    M(g, G.cyl(1, 6), dark, [0, 0, 0], [0.32, 0.05, 0.32], [Math.PI / 2, 0, Math.PI / 6]);
    M(g, G.tor(0.1, 6), bronze, [0, 0, 0.02], 0.32, [0, 0, Math.PI / 6]);
    M(g, G.cone(8), gm, [0, 0.08, 0.035], [0.08, 0.16, 0.01], [0, 0, Math.PI]); M(g, G.cone(8), gm, [0, -0.08, 0.035], [0.08, 0.16, 0.01]);
    const ring = M(g, G.tor(0.06, 24), gm, [0, 0, 0.04], 0.22);
    const D = dimsOf(rig), c = xg(rig, rig.bones.chest, 'hourEmblem', [0, 0.2, D.chestD + 0.04]);
    M(c, G.cone(6), gm, [0, 0.035, 0], [0.03, 0.06, 0.012], [0, 0, Math.PI]); M(c, G.cone(6), gm, [0, -0.035, 0], [0.03, 0.06, 0.012]);
    rig.updaters.push((dt, t) => { ring.rotation.z -= dt * 1.5; ring.scale.setScalar(0.22 + Math.sin(t * 2) * 0.015); });
  },
  e2_bosluk_kahini(rig, kit, def) {
    // float: lift the whole skeleton (humanoid.js scaler, or hips on the fallback rig)
    const lift = Number(def.hoverBuiltIn) || 0.9;
    if (rig.scaler) rig.scaler.position.y += lift; else if (rig.bones.hips) rig.bones.hips.position.y += lift;
    rig.height += lift; rig.headY += lift; if (typeof rig.headCenterY === 'number') rig.headCenterY += lift;
    const D = dimsOf(rig), g = xg(rig, rig.bones.chest, 'voidEye', [0, 0.55, -D.chestD - 0.3]);
    const am = kit.mat(colOf(def, 'accent'), { glow: true, ei: 2 }), disc = kit.mat('#04010a', { metal: 0.9, rough: 0.1, opacity: 0.75, double: true });
    const white = kit.mat('#ffe8ff', { glow: true, ei: 1.6 }), pupil = kit.mat('#000000', { rough: 0.1 }), stone = kit.mat('#2a2633', { rough: 0.9, flat: true });
    M(g, G.tor(0.05, 40), am, [0, 0, 0], 0.5);
    M(g, G.cyl(1, 28), disc, [0, 0, -0.01], [0.46, 0.01, 0.46], [Math.PI / 2, 0, 0]);
    const eye = M(g, G.sph(), white, [0, 0, 0.02], [0.24, 0.11, 0.04]);
    const pu = M(g, G.sph(), pupil, [0, 0, 0.055], [0.055, 0.085, 0.02]);
    const runes = piv(g, 'runes');
    for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; M(runes, G.box(), am, [Math.cos(a) * 0.6, Math.sin(a) * 0.6, 0], [0.05, 0.08, 0.01], [0, 0, a]); }
    const tabs = piv(rig.root, 'tablets', [0, lift + (rig.height - lift) * 0.45, 0]);
    for (let i = 0; i < 3; i++) { const a = i / 3 * Math.PI * 2; const tb = piv(tabs, 'tablet' + i, [Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95]);
      M(tb, G.box(), stone, [0, 0, 0], [0.22, 0.32, 0.05]); M(tb, G.box(), am, [0, 0, 0.03], [0.12, 0.2, 0.005]); tb.rotation.y = -a + Math.PI / 2; }
    const pad = M(rig.root, G.tor(0.08, 32), am, [0, lift - 0.08, 0], [0.45, 0.45, 0.45], [Math.PI / 2, 0, 0]);
    rig.updaters.push((dt, t) => { runes.rotation.z += dt * 0.6; tabs.rotation.y -= dt * 0.5; pu.position.x = Math.sin(t * 0.9) * 0.1; eye.scale.y = 0.11 * (Math.sin(t * 0.6) > 0.97 ? 0.15 : 1);
      tabs.position.y = lift + (rig.height - lift) * 0.45 + Math.sin(t * 1.4) * 0.06; pad.rotation.z += dt; });
  },
  e2_kizil_patron(rig, kit, def) {
    const D = dimsOf(rig);
    const h = xg(rig, rig.bones.head, 'bossHat', [0, D.headC + D.headR * 0.75, -0.01]);
    const felt = kit.mat('#141418', { rough: 0.85 }), band = kit.mat(colOf(def, 'primary'), { rough: 0.6 }), gold = kit.mat(colOf(def, 'accent'), { metal: 0.95, rough: 0.2 });
    M(h, G.cyl(1, 16), felt, [0, 0, 0], [D.headR * 1.9, 0.012, D.headR * 1.9]);
    M(h, G.cyl(0.9, 16), felt, [0, 0.07, 0], [D.headR * 1.05, 0.13, D.headR * 1.05]);
    M(h, G.cyl(1, 16), band, [0, 0.025, 0], [D.headR * 1.07, 0.03, D.headR * 1.07]);
    const c = xg(rig, rig.bones.chest, 'goldChain', [0, 0.26, 0.02]);
    M(c, G.tor(0.06, 28), gold, [0, 0, 0], [D.chestW * 0.9, D.chestW * 0.9, D.chestW * 0.9], [Math.PI / 2 - 0.35, 0, 0]);
    M(c, G.oct(), gold, [0, -0.08, D.chestD + 0.02], 0.035);
    const k = xg(rig, rig.bones.hips, 'coatSkirt', [0, -0.05, 0]);
    M(k, G.cyl(0.62, 12), kit.mat(colOf(def, 'primary'), { rough: 0.7, double: true }), [0, -0.3, -0.01], [0.27, 0.6, 0.22]);
  },
};
Object.assign(EXTRAS, EXTRAS2);

/* ------------------------------------------------------------------ v3 faction dressing (humanoid enemies) */
// Humanoid enemies share the hero body builder, so without extra silhouette work they read as recoloured heroes. dressRig() adds
// faction-specific gear on top of the spec parts: robots get power packs/vents/pistons, shadow creatures trailing smoke and
// claws, sand guards bronze tassets and sashes, lava dwarves basalt plates and embers, the gang spiked pads and chains ...
// Budget: low adds nothing but the ground mist that replaces the spec 'aura' (fewer tris than before), medium adds 2-6
// signature meshes, high the full set (≤ ~3k tris). All geometry is shared (G cache); materials come from the rig's kit.
const STYLE = {
  m_robot: 'robot', e_komutan: 'robot', e_dev_robot: 'robot', b_robot_imparator: 'robot', m2_kalkan_birimi: 'robot', m2_kivilcim_topcusu: 'robot',
  e2_demir_yargic: 'robot', e2_simsek_muhafizi: 'robot',
  m_golge: 'beast_shadow', e_golge_sovalye: 'shadow', b_golge_lordu: 'shadow', m2_golge_rahibi: 'shadow', m2_golge_suikastci: 'shadow',
  e2_tarikat_basrahibi: 'shadow', e_buyucu: 'shadow',
  m_zaman: 'sand', m2_saat_nobetcisi: 'sand', m2_kum_okcusu: 'sand', e2_cag_sovalyesi: 'sand', b_zaman_bekcisi: 'sand',
  m_lav: 'lava', b_lav_titan: 'lava', m_kristal: 'crystal', m_nisanci: 'cyber',
  m2_cete_tetikcisi: 'gang', m2_cete_kabadayisi: 'gang', m2_patlayici_kurye: 'gang', e2_kizil_patron: 'gang',
  m2_hiclik_sifacisi: 'void', e2_bosluk_kahini: 'void',
};
const FACTION_STYLE = { demir_lejyon: 'robot', golge_tarikati: 'shadow', zaman_muhafizlari: 'sand', bosluk_kultu: 'void', kizil_cete: 'gang' };
// spec handed to the body builder: the spec 'aura' part (a tall additive cylinder that renders as a dark slab under bloom) is
// replaced by mistAura() below; everything else is passed through unchanged (def.model itself is never mutated).
function enemySpec(model) {
  if (!model || !Array.isArray(model.parts) || !model.parts.some((p) => p && p.type === 'aura')) return model;
  return { ...model, parts: model.parts.filter((p) => !(p && p.type === 'aura')) };
}
const dimX = (rig) => ({ ...dimsOf(rig), shW: rig.dims?.shoulderW ?? 0.235, pelvisW: rig.dims?.pelvisW ?? 0.16, waistD: rig.dims?.waistD ?? 0.1 });
const YXZ = (m) => { m.rotation.order = 'YXZ'; return m; };

// ground mist ring (shadow / void enemies and anything that asked for an 'aura')
function mistAura(rig, kit, color) {
  const r = Math.max(0.42, Math.min(1.4, rig.radius || 0.45)) * 1.2, H = rig.height || 1.8;
  const g = piv(rig.root, 'mistAura');
  M(g, G.cyl(1, 24), kit.mat('#05030a', { opacity: 0.5, rough: 1 }), [0, 0.006, 0], [r * 0.8, 0.002, r * 0.8]);
  const disc = dyn(M(g, G.cyl(1, 24), kit.mat(color, { glow: true, ei: 0.55, opacity: 0.22 }), [0, 0.01, 0], [r, 0.002, r]));
  const ring = MED() ? dyn(M(g, G.tor(0.025, 30), kit.mat(color, { glow: true, ei: 1.3, opacity: 0.7 }), [0, 0.02, 0], [r * 0.92, r * 0.92, r * 0.92], [Math.PI / 2, 0, 0])) : null;
  const wisps = [];
  if (HI()) {
    const wm = kit.mat(color, { glow: true, ei: 0.8, opacity: 0.22, double: true });
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; const w = dyn(M(g, G.cone(5), wm, [Math.cos(a) * r * 0.75, 0.2, Math.sin(a) * r * 0.75], [0.05, 0.4, 0.05])); wisps.push([w, a, i]); }
  }
  rig.updaters.push((dt, t) => {
    const k = 1 + Math.sin(t * 2.2) * 0.05; disc.scale.set(r * k, 0.002, r * k);
    if (ring) ring.rotation.z += dt * 0.6;
    for (const [w, a, i] of wisps) {
      const ph = (t * 0.35 + i / 6) % 1, rr = r * (0.75 - ph * 0.25);
      const s = Math.sin(ph * Math.PI), sy = 0.25 + ph * 0.35;
      w.position.set(Math.cos(a + ph) * rr, ph * H * 0.45 + sy * 0.5, Math.sin(a + ph) * rr); w.scale.set(0.05 * s + 0.005, sy, 0.05 * s + 0.005);
    }
  });
}

const DRESS = {
  robot(rig, kit, def) {
    const D = dimX(rig), b = rig.bones, c = (k) => colOf(def, k);
    const dark = kit.mat(c('secondary'), { metal: 0.8, rough: 0.38, tex: 'metalPanel' }), plate = kit.mat(c('primary'), { metal: 0.8, rough: 0.3, tex: 'metalPanel' });
    const chrome = kit.mat('#c9ced6', { metal: 1, rough: 0.18 }), gm = kit.mat(c('glow'), { glow: true, ei: 2 });
    if (!MED()) return;
    // back power unit with a glowing reactor core
    const bp = xg(rig, b.chest, 'powerPack', [0, 0.16, -D.chestD - 0.045]);
    M(bp, G.rbox(), dark, [0, 0, 0], [D.chestW * 1.3, 0.25, 0.1]);
    const core = dyn(M(bp, G.cyl(1, 14), gm, [0, 0.01, -0.052], [0.05, 0.012, 0.05], [Math.PI / 2, 0, 0]));
    if (HI()) {
      M(bp, G.tor(0.18, 18), chrome, [0, 0.01, -0.053], 0.06);
      for (let i = 0; i < 4; i++) for (const x of [-1, 1]) M(bp, G.box(), plate, [x * D.chestW * 0.42, -0.085 + i * 0.028, -0.052], [D.chestW * 0.38, 0.012, 0.012]);
      for (const x of [-1, 1]) { M(bp, G.cyl(0.8, 8), dark, [x * D.chestW * 0.45, 0.16, 0.01], [0.026, 0.09, 0.026]); M(bp, G.cyl(1, 8), gm, [x * D.chestW * 0.45, 0.205, 0.01], [0.018, 0.004, 0.018]); }
      // cables back → hips
      for (const x of [-1, 1]) seg(bp, [x * 0.06, -0.12, 0.0], [x * 0.08, -0.34, 0.03], 0.012, dark, 1, 6);
      for (const sd of ['L', 'R']) {
        const x = sideX(sd);
        const sh = xg(rig, b['sh' + sd], 'statusLight' + sd, [x * 0.02, 0.075, -0.02]);
        M(sh, G.box(), gm, [0, 0, 0], [0.03, 0.012, 0.05]);
        // forearm hydraulic piston (outer side)
        const fa = xg(rig, b['el' + sd], 'piston' + sd, [x * 0.05, -0.02, -0.025]);
        seg(fa, [0, 0, 0], [0, -0.13, 0], 0.016, dark, 1, 8); seg(fa, [0, -0.12, 0], [0, -0.22, 0], 0.008, chrome, 1, 6);
        // knee armour block
        const kn = xg(rig, b['kn' + sd], 'kneeBlock' + sd, [0, 0.0, 0.07]);
        M(kn, G.rbox(), plate, [0, 0, 0], [0.085, 0.09, 0.04]); M(kn, G.box(), gm, [0, -0.025, 0.021], [0.04, 0.008, 0.004]);
      }
    }
    rig.updaters.push((dt, t) => { const k = 0.5 + 0.5 * Math.sin(t * 3.1); core.scale.set(0.045 + k * 0.01, 0.012, 0.045 + k * 0.01); });
  },
  shadow(rig, kit, def, beast) {
    const D = dimX(rig), b = rig.bones, c = (k) => colOf(def, k);
    const sm = kit.mat(c('glow'), { glow: true, ei: 0.7, opacity: 0.3, double: true }), dm = kit.mat('#07050c', { rough: 0.9, opacity: 0.78, double: true });
    if (!MED()) return;
    // trailing smoke mantle from the shoulders
    const g = xg(rig, b.chest, 'shadowMantle', [0, 0.27, -D.chestD * 0.7]);
    const n = HI() ? 5 : beast ? 0 : 2, wisps = [];
    for (let i = 0; i < n; i++) {
      const p = HI() ? piv(g, 'wisp' + i, [(i - (n - 1) / 2) * 0.085, 0, 0]) : g; // medium: one swaying mesh (merged pair)
      if (!HI()) p.position.x = 0;
      M(p, G.cone(6), HI() && i % 2 ? sm : dm, [0, -0.34, -0.1], [0.075 - Math.abs(i - (n - 1) / 2) * 0.008, 0.75 - Math.abs(i - (n - 1) / 2) * 0.1, 0.035], [Math.PI - 0.32, 0, 0]);
      if (HI()) wisps.push(p); else { p.children[p.children.length - 1].position.x = (i - 0.5) * 0.16; if (i === 0) wisps.push(p); }
    }
    const claws = [];
    if (beast) {
      const cm = kit.mat(c('glow'), { glow: true, ei: 1.4 });
      for (const sd of ['L', 'R']) {
        const h = xg(rig, b['hand' + sd], 'claws' + sd, [0, -0.06, 0.015]);
        for (let i = 0; i < 3; i++) claws.push(M(h, G.claw(), cm, [(i - 1) * 0.022, -0.06, 0], [0.011, 0.13 - Math.abs(i - 1) * 0.02, 0.012], [0, 0, Math.PI]));
      }
    }
    if (HI()) {
      // smoky hands + spine of dark shards
      for (const sd of ['L', 'R']) { const h = xg(rig, b['hand' + sd], 'handSmoke' + sd, [0, -0.05, 0]); M(h, G.ico(1), sm, [0, 0, 0], 0.075); }
      const sp = xg(rig, b.chest, 'shadowSpine', [0, 0.1, -D.chestD - 0.01]);
      for (let i = 0; i < 4; i++) M(sp, G.claw(), dm, [0, 0.18 - i * 0.09, 0], [0.014, 0.1 - i * 0.012, 0.014], [-1.2, 0, 0]);
    }
    rig.updaters.push((dt, t) => { wisps.forEach((p, i) => { p.rotation.x = Math.sin(t * 2.6 + i * 1.3) * 0.22 - 0.05; p.rotation.z = Math.sin(t * 1.7 + i) * 0.12; }); });
  },
  beast_shadow(rig, kit, def) { DRESS.shadow(rig, kit, def, true); },
  sand(rig, kit, def) {
    if (!MED()) return;
    const D = dimX(rig), b = rig.bones, c = (k) => colOf(def, k);
    const bronze = kit.mat(c('accent'), { metal: 0.85, rough: 0.32, tex: 'metal' }), cloth = kit.mat(c('secondary'), { rough: 0.85, tex: 'fabric', double: true });
    const gm = kit.mat(c('glow'), { glow: true, ei: 1.8 });
    // bronze tasset plates flaring from the belt
    const t = xg(rig, b.hips, 'tassets', [0, -0.02, 0]);
    const angs = HI() ? [-1.35, -0.7, 0, 0.7, 1.35] : [-0.38, 0.38];
    const R = D.pelvisW * 0.95, Rz = D.waistD * 1.25;
    for (const a of angs) { const p = YXZ(M(t, G.rbox(), bronze, [Math.sin(a) * R, -0.1, Math.cos(a) * Rz], [HI() ? 0.08 : 0.11, 0.17, 0.014], [-0.2, a, 0])); void p; }
    if (HI()) {
      M(t, G.box(), cloth, [0, -0.17, -Rz], [0.2, 0.32, 0.012], [0.12, 0, 0]);
      M(t, G.box(), gm, [0, -0.06, Rz * 1.02 + 0.008], [0.03, 0.03, 0.006], [0, 0, Math.PI / 4]);
      // sash across the chest
      const ch = xg(rig, b.chest, 'sash', [0, 0.15, D.chestD + 0.012]);
      M(ch, G.box(), cloth, [0, 0, 0], [0.065, 0.46, 0.012], [0, 0, 0.72]);
      const bk = xg(rig, b.chest, 'sashBack', [0, 0.15, -D.chestD - 0.012]);
      M(bk, G.box(), cloth, [0, 0, 0], [0.065, 0.46, 0.012], [0, 0, -0.72]);
      // falling sand grains at the hips
      const sand = piv(rig.root, 'sandFall'); const k = rig.scaler ? rig.scaler.scale.x : (rig.height || 1.8) / 1.8; const hy = (rig.dims?.hipsY ?? 0.95) * k;
      const grains = [];
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; grains.push([dyn(M(sand, G.ico(0), gm, [0, 0, 0], 0.012 * k)), a, i]); }
      rig.updaters.push((dt, tt) => { for (const [m, a, i] of grains) { const ph = (tt * 0.5 + i / 6) % 1; m.position.set(Math.cos(a) * 0.2 * k, hy * (0.85 - ph * 0.8), Math.sin(a) * 0.14 * k); m.scale.setScalar(0.012 * k * (1 - ph * 0.7)); } });
    }
    // bronze crest fin on the head
    const h = xg(rig, b.head, 'crest', [0, D.headC + D.headR * 1.02, -0.01]);
    M(h, G.box(), bronze, [0, 0.03, 0], [0.016, 0.07, D.headR * 2.1]);
    if (HI()) M(h, G.box(), gm, [0, 0.07, 0], [0.008, 0.012, D.headR * 1.8]);
  },
  lava(rig, kit, def) {
    const D = dimX(rig), dd = rig.dims || {}, b = rig.bones, c = (k) => colOf(def, k);
    const basalt = kit.mat('#1c1512', { rough: 0.95, metal: 0.05, flat: true, tex: 'leather' }), magma = kit.mat(c('glow'), { glow: true, ei: 2.4 });
    const titan = def.id === 'b_lav_titan';
    if (!MED()) return;
    const rocks = (bone, name, p, s, n) => { const g = xg(rig, bone, name, p);
      for (let i = 0; i < n; i++) M(g, G.dod(), basalt, [(i - (n - 1) / 2) * s * 0.9, i % 2 * s * 0.3, (i % 2 ? -1 : 1) * s * 0.2], [s, s * 0.75, s], [0.4 + i, i * 1.3, 0.3]);
      if (HI()) M(g, G.ico(0), magma, [0, -s * 0.35, 0], s * 0.65); return g; };
    // heavy basalt pauldrons: a big boulder with a molten seam (medium: one rock each)
    if (!titan) for (const sd of ['L', 'R']) rocks(b['sh' + sd], 'basaltSh' + sd, [sideX(sd) * 0.03, 0.07, 0], 0.1, HI() ? 3 : 1);
    if (!HI()) return; // medium: the bigger pauldrons only (same draw calls as before)
    // glowing magma fists
    if (!titan) for (const sd of ['L', 'R']) { const h = xg(rig, b['hand' + sd], 'magmaFist' + sd, [0, -0.05, 0.01]); M(h, G.ico(1), magma, [0, -0.01, 0.015], (dd.foreR || 0.06) * 1.45); }
    // magma veins down the forearms and shins (thin emissive seams on the limb surface)
    const vein = (bone, name, len, r, sd) => { const g = xg(rig, bone, name, [0, 0, 0]); const x = sideX(sd) * r * 0.55, z = r * 0.75;
      seg(g, [x, -len * 0.08, z], [x * 0.6, -len * 0.55, z * 1.05], 0.014, magma, 0.8, 5);
      seg(g, [x * 0.6, -len * 0.55, z * 1.05], [-x * 0.3, -len * 0.92, z * 0.95], 0.011, magma, 0.6, 5); };
    for (const sd of ['L', 'R']) { vein(b['el' + sd], 'veinArm' + sd, dd.fa || 0.27, dd.foreR || 0.06, sd); vein(b['kn' + sd], 'veinShin' + sd, dd.shin || 0.43, dd.shinR || 0.07, sd); }
    {
      for (const sd of ['L', 'R']) { rocks(b['el' + sd], 'basaltArm' + sd, [sideX(sd) * 0.05, -0.1, -0.01], 0.055, 2); rocks(b['kn' + sd], 'basaltKnee' + sd, [0, 0.0, 0.07], 0.055, 1); }
      rocks(b.chest, 'basaltBack', [0, 0.2, -D.chestD - 0.04], 0.085, 3);
      // cracked molten core in the chest
      const core = xg(rig, b.chest, 'magmaCore', [0, 0.17, D.chestD + 0.005]);
      M(core, G.dod(), basalt, [0, 0, 0], [0.1, 0.09, 0.03], [0, 0, 0.3]);
      M(core, G.ico(0), magma, [0, 0, 0.018], [0.04, 0.035, 0.02]);
      for (let i = 0; i < 4; i++) { const a = i * 1.6 + 0.4; M(core, G.box(), magma, [Math.cos(a) * 0.055, Math.sin(a) * 0.05, 0.022], [0.012, 0.075, 0.008], [0, 0, a + Math.PI / 2]); }
      // rising embers
      const em = piv(rig.root, 'embers'), H = rig.height || 1.8, pts = [];
      for (let i = 0; i < 7; i++) pts.push([dyn(M(em, G.ico(0), magma, [0, 0, 0], 0.015)), i]);
      rig.updaters.push((dt, t) => { for (const [m, i] of pts) { const ph = (t * 0.4 + i / 7) % 1, a = i * 2.3 + ph * 1.5; m.position.set(Math.cos(a) * 0.3 * (1 + ph), H * (0.55 + ph * 0.6), Math.sin(a) * 0.25 * (1 + ph)); m.scale.setScalar(0.018 * (1 - ph)); } });
    }
  },
  crystal(rig, kit, def) {
    const b = rig.bones, c = (k) => colOf(def, k), D = dimX(rig);
    const deep = '#' + new THREE.Color(c('accent')).offsetHSL(0, 0.15, -0.18).getHexString();
    const cry = kit.mat(deep, { glow: true, ei: 0.45, flat: true, metal: 0.3, rough: 0.12 }), core = kit.mat(c('glow'), { glow: true, ei: 1.8, flat: true });
    const cluster = (bone, name, p, s, n, tilt, inner) => { const g = xg(rig, bone, name, p);
      for (let i = 0; i < n; i++) M(g, G.oct(), cry, [(i - (n - 1) / 2) * s * 0.5, 0, (i % 2) * s * 0.3], [s * 0.26, s * (1.9 - Math.abs(i - (n - 1) / 2) * 0.45), s * 0.26], [tilt[0], (i * 0.7), tilt[1] + (i - (n - 1) / 2) * 0.4]);
      if (inner) M(g, G.oct(), core, [0, -s * 0.2, 0], [s * 0.2, s * 0.5, s * 0.2], [tilt[0], 0, tilt[1]]); };
    if (!MED()) return;
    // big shoulder geodes break the humanoid outline (medium: these replace the old forearm crystals, same draw calls)
    for (const sd of ['L', 'R']) cluster(b['sh' + sd], 'cryShoulder' + sd, [sideX(sd) * 0.05, 0.12, -0.02], HI() ? 0.15 : 0.19, HI() ? 3 : 1, [-0.12, -sideX(sd) * 0.25], HI());
    if (!HI()) return;
    for (const sd of ['L', 'R']) cluster(b['el' + sd], 'cryArm' + sd, [sideX(sd) * 0.06, -0.1, -0.02], 0.09, 3, [0, -sideX(sd) * 0.9]);
    cluster(b.chest, 'cryBack', [0, 0.2, -D.chestD - 0.02], 0.17, 4, [-0.55, 0], true);
    for (const sd of ['L', 'R']) cluster(b['kn' + sd], 'cryKnee' + sd, [sideX(sd) * 0.04, -0.05, 0.05], 0.07, 2, [0.4, -sideX(sd) * 0.6]);
  },
  cyber(rig, kit, def) {
    if (!MED()) return;
    const b = rig.bones, c = (k) => colOf(def, k), D = dimX(rig);
    const dark = kit.mat(c('secondary'), { metal: 0.7, rough: 0.4, tex: 'carbon' }), gm = kit.mat(c('glow'), { glow: true, ei: 2.2 }), am = kit.mat(c('accent'), { glow: true, ei: 1.6 });
    const an = xg(rig, b.shL, 'antenna', [0.02, 0.06, -0.06]);
    seg(an, [0, 0, 0], [0.02, 0.36, -0.04], 0.007, dark, 0.6, 6); const tip = dyn(M(an, G.sph(0), gm, [0.02, 0.37, -0.04], 0.016));
    if (HI()) {
      // chest harness straps + ammo cells
      const hn = xg(rig, b.chest, 'harness', [0, 0.15, D.chestD + 0.01]);
      M(hn, G.box(), dark, [0, 0, 0], [0.05, 0.44, 0.012], [0, 0, -0.6]);
      for (let i = 0; i < 3; i++) M(hn, G.box(), am, [-0.07 + i * 0.065, 0.1 - i * 0.09, 0.012], [0.025, 0.035, 0.012], [0, 0, -0.6]);
      for (const sd of ['L', 'R']) { const th = xg(rig, b['leg' + sd], 'thighPouch' + sd, [sideX(sd) * 0.085, -0.15, 0]); M(th, G.rbox(), dark, [0, 0, 0], [0.04, 0.09, 0.08]); M(th, G.box(), am, [sideX(sd) * 0.021, 0.02, 0], [0.004, 0.012, 0.05]); }
    }
    rig.updaters.push((dt, t) => { tip.scale.setScalar((t * 1.5) % 1 < 0.2 ? 0.022 : 0.012); });
  },
  gang(rig, kit, def) {
    if (!MED()) return;
    const b = rig.bones, c = (k) => colOf(def, k), D = dimX(rig);
    const leather = kit.mat('#1e1a1c', { rough: 0.7, tex: 'leather' }), steel = kit.mat('#b8bcc4', { metal: 0.95, rough: 0.25 }), red = kit.mat(c('primary'), { rough: 0.7, tex: 'fabric' });
    // single spiked shoulder pad (asymmetric silhouette)
    const sp = xg(rig, b.shL, 'spikedPad', [0.02, 0.04, 0]);
    M(sp, G.dome(), leather, [0, 0, 0], [0.1, 0.08, 0.1], [0, 0, -0.35]);
    for (let i = 0; i < (HI() ? 3 : 2); i++) M(sp, G.cone(5), steel, [0.03, 0.065, (i - 1) * 0.045], [0.014, 0.07, 0.014], [0, 0, -0.5]);
    if (HI()) {
      // chain across the chest
      const ch = xg(rig, b.chest, 'chain', [0, 0.16, D.chestD + 0.015]);
      for (let i = 0; i < 7; i++) { const f = (i - 3) / 3; M(ch, G.tor(0.28, 10), steel, [f * D.chestW * 0.9, f * f * -0.06 + f * 0.1, 0], 0.018, [i % 2 ? 0 : Math.PI / 2, 0, 0.6]); }
      // bandana over the lower face
      const bd = xg(rig, b.head, 'bandana', [0, D.headC - D.headR * 0.42, 0.0]);
      M(bd, G.cyl(0.85, 12), red, [0, 0, 0], [D.headR * 1.04, D.headR * 0.42, D.headR * 1.02]);
      M(bd, G.cone(4), red, [0, -D.headR * 0.32, D.headR * 0.85], [D.headR * 0.5, D.headR * 0.4, D.headR * 0.12], [Math.PI, 0, 0]);
    }
  },
  void(rig, kit, def) {
    if (!MED()) return;
    const b = rig.bones, c = (k) => colOf(def, k), D = dimX(rig);
    const shard = kit.mat('#0a0512', { metal: 0.9, rough: 0.12, flat: true }), gm = kit.mat(c('glow'), { glow: true, ei: 1.8 });
    const g = xg(rig, b.head, 'voidHalo', [0, D.headC + D.headR * 0.3, -D.headR * 0.6]); const n = HI() ? 7 : 3, list = [];
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, rr = D.headR * 2.1, p = [-Math.sin(a) * rr, Math.cos(a) * rr, 0];
      M(g, G.oct(), shard, p, [0.025, 0.075, 0.025], [0, 0, a]); if (i % 2 === 0) M(g, G.oct(), gm, [p[0], p[1], 0.012], [0.012, 0.04, 0.012], [0, 0, a]); void list; }
    rig.updaters.push((dt, t) => { g.rotation.z += dt * 0.5; g.position.y = (D.headC + D.headR * 0.3) * (rig.scaler ? 1 : (rig.height || 1.8) / 1.8) + Math.sin(t * 1.4) * 0.01; });
  },
};
// knights whose spec greaves were dropped for the 40k budget get light shin guards instead (one merged mesh per leg, every quality)
const KNIGHT_SHINS = { e_golge_sovalye: 'secondary', e2_cag_sovalyesi: 'accent' };
function knightShins(rig, kit, def) {
  const dd = rig.dims || {}, b = rig.bones, shin = dd.shin || 0.43, sr = dd.shinR || 0.065, kr = dd.kneeR || 0.06;
  const plate = kit.mat(colOf(def, KNIGHT_SHINS[def.id]), { metal: 0.85, rough: 0.32, tex: 'metal' });
  for (const sd of ['L', 'R']) {
    const g = xg(rig, b['kn' + sd], 'shinGuard' + sd, [0, 0, 0]);
    M(g, G.rbox(), plate, [0, -shin * 0.47, sr * 0.62], [sr * 1.9, shin * 0.74, sr * 0.9], [0.04, 0, 0]);
    M(g, G.rbox(), plate, [0, -0.005, kr * 0.85], [kr * 1.9, kr * 1.7, kr * 0.8]);
    if (MED()) M(g, G.cone(4), plate, [0, -0.005, kr * 1.3], [kr * 0.45, kr * 1.4, kr * 0.45], [Math.PI / 2, Math.PI / 4, 0]);
    if (HI()) M(g, G.box(), kit.mat(colOf(def, 'glow'), { glow: true, ei: 1.6 }), [0, -shin * 0.47, sr * 1.08], [sr * 0.18, shin * 0.6, 0.006], [0.04, 0, 0]);
  }
}
const MIST_STYLES = { shadow: 1, beast_shadow: 1, void: 1 };
let DRESSING = false;
function dressRig(rig, kit, def) {
  DRESSING = true;
  try { dressRig0(rig, kit, def); } finally { DRESSING = false; }
}
function dressRig0(rig, kit, def) {
  const style = STYLE[def.id] || FACTION_STYLE[def.faction];
  const hadAura = !!(def.model && Array.isArray(def.model.parts) && def.model.parts.some((p) => p && p.type === 'aura'));
  if (!def.fly && (hadAura || (MIST_STYLES[style] && HI()))) mistAura(rig, kit, colOf(def, 'glow'));
  if (style && DRESS[style]) DRESS[style](rig, kit, def);
  if (KNIGHT_SHINS[def.id]) knightShins(rig, kit, def);
}

/* ------------------------------------------------------------------ build */
function ensureRig(rig) {
  rig.bones = rig.bones || {};
  for (const n of BONE_NAMES) if (!rig.bones[n]) { const o = new THREE.Object3D(); o.name = n; rig.root.add(o); rig.bones[n] = o; }
  rig.updaters = Array.isArray(rig.updaters) ? rig.updaters : [];
  rig.materials = Array.isArray(rig.materials) ? rig.materials : [];
  rig.glowMats = Array.isArray(rig.glowMats) ? rig.glowMats : [];
  const num = (v, d) => (typeof v === 'number' && isFinite(v) && v > 0 ? v : d);
  rig.height = num(rig.height, 1.8); rig.radius = num(rig.radius, 0.45); rig.headY = num(rig.headY, rig.height * 0.88);
  return rig;
}

function validSpecRig(r) { return r && r.root && r.root.isObject3D && r.bones && r.bones.head && r.bones.armR && r.bones.legL; }

// Meshes that a part hid for good (the face under a full helmet/mask, a hand replaced by an arm cannon) still cost triangles and
// shadow-pass work; nothing shows them again, so drop them (objects stay, only hidden meshes leave). Saves ~2.2k tris on high.
function pruneHidden(root) {
  const dead = [];
  root.traverse((o) => { if (o.isMesh && o !== root) { let p = o; while (p && p !== root) { if (p.visible === false) { dead.push(o); break; } p = p.parent; } } });
  for (const m of dead) if (m.parent) m.parent.remove(m); // geometry left to the builder's own dispose (it may be cached)
}
function finishRig(rig, kit, def, applyScale) {
  ensureRig(rig);
  if (applyScale && !rig._custom) { try { pruneHidden(rig.root); } catch (e) { /* keep as built */ } }
  if (applyScale && !rig._custom) { try { dressRig(rig, kit, def); } catch (e) { if (typeof console !== 'undefined') console.warn('[enemies] dressing failed', def.id, e); } }
  if (EXTRAS[def.id]) { try { EXTRAS[def.id](rig, kit, def); } catch (e) { if (typeof console !== 'undefined') console.warn('[enemies] extras failed', def.id, e); } }
  // fewer draw calls: merge static siblings of custom rigs everywhere, of humanoid rigs only inside the dressing groups
  try { mergeStatic(rig.root, kit, rig._custom ? null : (o) => o.userData.xg || o.name === 'mistAura'); } catch (e) { if (typeof console !== 'undefined') console.warn('[enemies] merge failed', def.id, e); }
  // custom (non-humanoid) rigs: cast shadows when the preset renders them (humanoid.js does the same for its own meshes)
  {
    const sh = !!globalThis.__NL_SHADOWS && HI();
    rig.root.traverse((o) => { if (o.isMesh && o.castShadow !== sh) { const m = o.material; o.castShadow = sh && !(m && (m.transparent || m.userData?.glow)); } });
  }
  // merge kit materials
  for (const m of kit.materials) if (!rig.materials.includes(m)) rig.materials.push(m);
  for (const m of kit.glowMats) if (!rig.glowMats.includes(m)) rig.glowMats.push(m);
  // scale
  const s = applyScale ? (def.scale || 1) : 1;
  if (s !== 1) { rig.root.scale.multiplyScalar(s); rig.height *= s; rig.radius *= s; rig.headY *= s; if (typeof rig.headCenterY === 'number') rig.headCenterY *= s; }
  if (applyScale) rig.radius = Math.min(rig.radius, def.kind === 'boss' ? 2.2 : 1.3); // b2 rigs keep their own (≤2.8) radius
  // tint & dispose wrappers
  const origTint = rig.setTint, origDispose = rig.dispose;
  rig.setTint = (hex) => { if (typeof origTint === 'function') { try { origTint.call(rig, hex); } catch (e) { /* ignore */ } } kit.tint(hex); };
  rig.dispose = () => {
    if (typeof origDispose === 'function') { try { origDispose.call(rig); } catch (e) { /* ignore */ } }
    kit.dispose(); if (rig.root.parent) rig.root.parent.remove(rig.root);
  };
  rig.enemyId = def.id; rig.kind = def.kind; rig.animStyle = def.anim;
  if (def.faction) rig.faction = def.faction;
  if (def.element) rig.element = def.element;
  rig.root.name = 'enemy:' + def.id; rig.root.userData.enemyId = def.id;
  return rig;
}

// v1 boss used when a b2_* boss is unknown or its builder is missing (deterministic per id).
const V1_BOSS_FALLBACK = ['b_mekanik_ejder', 'b_golge_lordu', 'b_kristal_dev', 'b_zaman_bekcisi', 'b_bocek_kralice', 'b_lav_titan', 'b_hiclik_yildizi', 'b_robot_imparator'];
function bossFallbackId(id) { let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return V1_BOSS_FALLBACK[h % V1_BOSS_FALLBACK.length]; }

/** Build the 3D rig for an enemy id (v1, m2_*, e2_*, b2_*). Unknown ids fall back to m_robot (unknown b2_* → a v1 boss). def.scale is applied here
 *  (b2_* rigs from enemies2.buildEnemy2 are used as returned: that builder applies its own scale). */
export function buildEnemy(id) {
  syncB2();
  LQ = readQ();
  let def = ALL_ENEMIES[id] || ENEMIES[id];
  if (!def) def = ENEMIES[typeof id === 'string' && id.startsWith('b2_') ? bossFallbackId(id) : 'm_robot'];
  const kit = makeKit();
  let rig = null;
  // b2_* bosses: delegate to bosses-v2 when its builder works
  if (typeof id === 'string' && id.startsWith('b2_') && def.id === id) {
    let fn = null; try { fn = B2.buildEnemy2; } catch (e) { fn = null; }
    if (typeof fn === 'function') {
      try { const r = fn(id); if (r && r.root && r.root.isObject3D) return finishRig(r, kit, def, false); }
      catch (e) { if (typeof console !== 'undefined') console.warn('[enemies] buildEnemy2 failed, using generic build', id, e); }
    }
    if (!def.model || typeof def.model !== 'object') def = ENEMIES[bossFallbackId(id)];
  }
  const custom = def.model && def.model.custom && CUSTOM[def.model.custom];
  if (custom) {
    try { rig = custom(def.model, kit); if (rig) rig._custom = true; } catch (e) { if (typeof console !== 'undefined') console.warn('[enemies] custom build failed', id, e); rig = null; }
  } else if (typeof HUM.buildFromSpec === 'function') {
    try { const r = HUM.buildFromSpec(enemySpec(def.model)); if (validSpecRig(r)) rig = r; } catch (e) { if (typeof console !== 'undefined') console.warn('[enemies] buildFromSpec failed, using fallback', id, e); rig = null; }
  }
  if (!rig) {
    const spec = custom ? { ...def.model, body: 'athletic', height: 1.8, parts: [] } : enemySpec(def.model);
    rig = buildSimpleHumanoid(spec || ENEMIES.m_robot.model, kit);
  }
  return finishRig(rig, kit, def, true);
}
