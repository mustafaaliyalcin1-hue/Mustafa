// NOVA LEJYON — enemies: minions, elites and bosses (all original designs, Turkish names).
// export const ENEMIES = { [id]: EnemyDef }, export function buildEnemy(id) → Rig
//
// Humanoid enemies use buildFromSpec() from humanoid.js when it works; otherwise a small built-in
// humanoid builder (same bone layout) is used. Non-humanoids (insects, drone, dragon, crystal giant,
// void star, insect queen) are built here from primitives and expose the same bone names mapped to
// sensible pivots (dragon: head=head, front legs=arms, hind legs=legs; drone: rotor arms=arms ...).
// buildEnemy() ALREADY applies def.scale to rig.root (rig.height/radius/headY are final world sizes).
import * as THREE from 'three';
import * as HUM from './humanoid.js';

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
        { type: 'cape', color: 'primary' }, { type: 'void_sword', side: 'R', color: 'glow', glow: true }, { type: 'greaves', color: 'secondary' },
        { type: 'eyes_glow' }, { type: 'aura', color: 'glow' }] },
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

/* ------------------------------------------------------------------ geometry cache (shared, never disposed) */
const GC = new Map();
const gcache = (key, make) => { let g = GC.get(key); if (!g) { g = make(); g.userData.shared = true; GC.set(key, g); } return g; };
const G = {
  box: () => gcache('box', () => new THREE.BoxGeometry(1, 1, 1)),
  sph: (q = 1) => gcache('sph' + q, () => new THREE.SphereGeometry(1, q ? 14 : 8, q ? 10 : 6)),
  cyl: (taper = 1, sides = 8) => gcache(`cyl${taper},${sides}`, () => new THREE.CylinderGeometry(taper, 1, 1, sides)),
  cone: (sides = 8) => gcache('cone' + sides, () => new THREE.ConeGeometry(1, 1, sides)),
  tor: (tube = 0.08, ts = 32) => gcache(`tor${tube},${ts}`, () => new THREE.TorusGeometry(1, tube, 6, ts)),
  ico: (d = 0) => gcache('ico' + d, () => new THREE.IcosahedronGeometry(1, d)),
  oct: () => gcache('oct', () => new THREE.OctahedronGeometry(1, 0)),
  dod: () => gcache('dod', () => new THREE.DodecahedronGeometry(1, 0)),
};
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
  const dispose = () => { for (const m of materials) m.dispose(); };
  return { materials, glowMats, mat, tint, dispose };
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
  const shell = kit.mat(C.primary, { metal: 0.4, rough: 0.35 }), shell2 = kit.mat(C.secondary, { metal: 0.3, rough: 0.45 });
  const legM = kit.mat(C.skin, { metal: 0.2, rough: 0.6 }), glow = kit.mat(C.glow, { glow: true }), acc = kit.mat(C.accent, { metal: 0.3, rough: 0.4 });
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
  }
  return { root, bones: b, height: 0.95, radius: 0.55, headY: 0.78, updaters: up };
}

function buildDrone(spec, kit) {
  const C = spec.colors, root = new THREE.Group(), up = [];
  const hull = kit.mat(C.primary, { metal: 0.8, rough: 0.3 }), dark = kit.mat(C.secondary, { metal: 0.6, rough: 0.5 });
  const acc = kit.mat(C.accent, { metal: 0.5, rough: 0.4 }), core = kit.mat(C.glow, { glow: true, ei: 2 }), eye = kit.mat('#ffe0a0', { glow: true, ei: 2.2 });
  const { b, v } = skeleton(root, {
    hips: [0, 1.4, 0], spine: [0, 0, 0], chest: [0, 0, 0], neck: [0, 0.02, 0.22], head: [0, 0, 0.06],
    shL: [0.2, 0.02, 0.12], elL: [0.32, 0.06, 0.2], handL: [0, 0.05, 0], shR: [-0.2, 0.02, 0.12], elR: [-0.32, 0.06, 0.2], handR: [0, 0.05, 0],
    legL: [0.2, 0.02, -0.14], knL: [0.32, 0.06, -0.2], footL: [0, 0.05, 0], legR: [-0.2, 0.02, -0.14], knR: [-0.32, 0.06, -0.2], footR: [0, 0.05, 0],
  });
  M(b.chest, G.sph(), hull, [0, 0, 0], [0.3, 0.24, 0.34]);
  M(b.chest, G.tor(0.14, 24), acc, [0, 0, 0], [0.31, 0.31, 0.31], [Math.PI / 2, 0, 0]);
  M(b.chest, G.box(), dark, [0, 0.2, -0.05], [0.18, 0.06, 0.22]);
  const coreM = M(b.hips, G.sph(), core, [0, -0.2, 0], [0.13, 0.13, 0.13]);
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + 0.4; M(b.hips, G.cone(4), dark, [Math.cos(a) * 0.12, -0.3, Math.sin(a) * 0.12], [0.03, 0.1, 0.03], [Math.PI, 0, 0]); }
  M(b.head, G.cyl(1, 12), dark, [0, 0, 0.02], [0.11, 0.06, 0.11], [Math.PI / 2, 0, 0]);
  M(b.head, G.sph(), eye, [0, 0, 0.05], [0.08, 0.08, 0.05]);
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
  const hull = kit.mat(C.primary, { metal: 0.8, rough: 0.35 }), bronze = kit.mat(C.secondary, { metal: 0.85, rough: 0.35 });
  const gold = kit.mat(C.accent, { metal: 0.9, rough: 0.25 }), dark = kit.mat(C.skin, { metal: 0.5, rough: 0.6 }), glow = kit.mat(C.glow, { glow: true, ei: 2 });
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
  for (let i = 0; i < 3; i++) { seg(b.neck, nk[i], nk[i + 1], 0.24 - i * 0.03, hull, 0.88); M(b.neck, G.tor(0.2, 16), bronze, nk[i + 1], 0.2 - i * 0.02, [Math.PI / 2 - 0.5, 0, 0]); }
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
    // wings
    const wing = piv(b.chest, 'wing' + sd, [x * 0.4, 0.45, -0.05]);
    const wp = [[0, 0, 0], [1.2 * x, 0.5, -0.2], [2.2 * x, 0.1, -0.4], [1.9 * x, -0.3, -0.75], [1.4 * x, -0.5, -0.95]];
    seg(wing, wp[0], wp[1], 0.07, bronze, 0.7);
    for (let i = 2; i < 5; i++) seg(wing, wp[1], wp[i], 0.035, hull, 0.5);
    M(wing, wingGeo(x), memb);
    M(wing, G.cone(4), gold, wp[1], [0.06, 0.22, 0.06], [0, 0, -x * 0.8]);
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
  const shell = kit.mat(C.primary, { metal: 0.45, rough: 0.3 }), shell2 = kit.mat(C.secondary, { metal: 0.35, rough: 0.4 });
  const leg = kit.mat(C.skin, { metal: 0.3, rough: 0.5 }), acc = kit.mat(C.accent, { metal: 0.5, rough: 0.3 }), glow = kit.mat(C.glow, { glow: true, ei: 1.8 });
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
  const rock = kit.mat(C.primary, { metal: 0.05, rough: 0.9, flat: true }), rock2 = kit.mat(C.secondary, { metal: 0.05, rough: 0.95, flat: true });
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
  const r1 = M(b.chest, G.tor(0.025, 48), glow, [0, 0, 0], 1.15, [Math.PI / 2 + 0.35, 0, 0]);
  const r2 = M(b.chest, G.tor(0.02, 48), kit.mat(C.accent, { glow: true, ei: 1.6 }), [0, 0, 0], 1.35, [Math.PI / 2 - 0.5, 0.4, 0]);
  // eye
  M(b.head, G.sph(), white, [0, 0, 0], [0.22, 0.2, 0.12]);
  const pupil = M(b.head, G.sph(0), coreM, [0, 0, 0.1], [0.09, 0.14, 0.05]);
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
      M(v, G.cyl(0.45, 7), rock, [0, 0.1, 0], [0.16, 0.24, 0.16]);
      M(v, G.cyl(1, 7), lava, [0, 0.225, 0], [0.075, 0.01, 0.075]);
      for (let i = 0; i < 3; i++) { const e = M(v, G.ico(0), lava, [0, 0.3 + i * 0.12, 0], 0.03); embers.push([e, i]); }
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

/** Build the 3D rig for an enemy id. Unknown ids fall back to m_robot. def.scale is applied here. */
export function buildEnemy(id) {
  const def = ENEMIES[id] || ENEMIES.m_robot;
  const kit = makeKit();
  let rig = null;
  const custom = def.model && def.model.custom && CUSTOM[def.model.custom];
  if (custom) {
    try { rig = custom(def.model, kit); } catch (e) { if (typeof console !== 'undefined') console.warn('[enemies] custom build failed', id, e); rig = null; }
  } else if (typeof HUM.buildFromSpec === 'function') {
    try { const r = HUM.buildFromSpec(def.model); if (validSpecRig(r)) rig = r; } catch (e) { if (typeof console !== 'undefined') console.warn('[enemies] buildFromSpec failed, using fallback', id, e); rig = null; }
  }
  if (!rig) {
    const spec = custom ? { ...def.model, body: 'athletic', height: 1.8, parts: [] } : def.model;
    rig = buildSimpleHumanoid(spec, kit);
  }
  ensureRig(rig);
  if (EXTRAS[def.id]) { try { EXTRAS[def.id](rig, kit, def); } catch (e) { if (typeof console !== 'undefined') console.warn('[enemies] extras failed', id, e); } }
  // merge kit materials
  for (const m of kit.materials) if (!rig.materials.includes(m)) rig.materials.push(m);
  for (const m of kit.glowMats) if (!rig.glowMats.includes(m)) rig.glowMats.push(m);
  // scale
  const s = def.scale || 1;
  if (s !== 1) { rig.root.scale.multiplyScalar(s); rig.height *= s; rig.radius *= s; rig.headY *= s; if (typeof rig.headCenterY === 'number') rig.headCenterY *= s; }
  rig.radius = Math.min(rig.radius, def.kind === 'boss' ? 2.2 : 1.3);
  // tint & dispose wrappers
  const origTint = rig.setTint, origDispose = rig.dispose;
  rig.setTint = (hex) => { if (typeof origTint === 'function') { try { origTint.call(rig, hex); } catch (e) { /* ignore */ } } kit.tint(hex); };
  rig.dispose = () => {
    if (typeof origDispose === 'function') { try { origDispose.call(rig); } catch (e) { /* ignore */ } }
    kit.dispose(); if (rig.root.parent) rig.root.parent.remove(rig.root);
  };
  rig.enemyId = def.id; rig.kind = def.kind; rig.animStyle = def.anim;
  rig.root.name = 'enemy:' + def.id; rig.root.userData.enemyId = def.id;
  return rig;
}
