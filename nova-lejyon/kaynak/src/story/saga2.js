// NOVA LEJYON v2 — Saga 2 "Zaman Savaşları" (agent "saga2"). Pure data, no imports, no DOM, no side effects.
//
// Exports (CONTRACT_V2 §9):
//   SAGA        Saga object: 8 chapters × 8-10 missions (ids 's2-<bölüm>-<n>'), endings A / B / gizli.
//   NPCS        story NPCs used in dialogue lines / cutscene actors ({ id, name, title, desc, role, era, color, model|self, voice }).
//   ENEMY_ALT   v2 enemy id → v1 fallback id (every enemy entry in the waves also carries `alt`).
//   ARENA_ALT   v2/v3 arena id → v1 fallback arena (every stage also carries `arenaAlt`).
//   FLAGS       every story flag this saga sets: { flag: Turkish description }.
//   classChest(cls) → item id of a class shard chest ('sandik_sinif_<cls>').
//   MISSION_IDS flat list of mission ids (chapter order).
//
// Plot (original): Kronos Valtor shatters the Sonsuzluk Kum Saati and the timeline breaks. Üstat Kumsaat, the old keeper of the
// Zaman Arşivi, guides NOVA LEJYON through the eras: kadim Ezelya (güneş saatleri uygarlığı), ortaçağ Demirtaç Krallığı and the
// machine-ruled Çarkkent 3077. Heroes meet their past ('gecmis' costume) and future ('gelecek' costume) selves. In bölüm 5 the
// mentor is revealed as the Zaman Hırsızı. Choices set flags that change later allies/enemies and decide endings A / B; collecting
// the five "Kayıp Saniye" (hidden missions) opens the hidden ending.
//
// Stage notes for the engine / battle:
//   • waves[].enemies[] = { id, alt, level, count, elite? }, waves[].boss = { id, alt, level } — use `alt` when `id` is unknown.
//   • objective is always one battle.js understands: 'kill' | 'survive' | 'boss'. Escort / defense missions are survival stages
//     that additionally carry `allyNpc` (who must survive) or `anchor` (time anchor to defend). Survival "zaman donması" stages
//     carry modifiers.timeFreeze = { every, duration } (periodic freeze of the heroes); battle may ignore unknown modifier keys.
//   • enemyHeroes[] may carry `costume` ('gecmis' / 'gelecek' = past / future self).
//   • recPower / requires.minPower are TEAM power (sum of the 3 heroes, progression.teamPower).
//   • rewards.items may contain class chests 'sandik_sinif_<cls>' (economy must define them; see classChest).

const NAR = 'anlatici';
const L = (who, text, expr, side) => {
  const o = { who, text };
  if (expr) o.expr = expr;
  if (side) o.side = side;
  return o;
};

// ------------------------------------------------------------------ fallbacks
export const ENEMY_ALT = Object.freeze({
  m2_kalkan_birimi: 'm_robot', m2_tamir_dronu: 'm_drone', m2_kivilcim_topcusu: 'm_nisanci',
  m2_golge_rahibi: 'm_golge', m2_golge_suikastci: 'm_golge', m2_kara_kuzgun: 'm_golge',
  m2_igne_ari: 'm_bocek', m2_asit_tukuren: 'm_bocek', m2_siskin_kese: 'm_bocek',
  m2_saat_nobetcisi: 'm_zaman', m2_kum_okcusu: 'm_nisanci',
  m2_bosluk_ruhu: 'm_golge', m2_hiclik_sifacisi: 'm_golge',
  m2_cete_kabadayisi: 'm_robot', m2_cete_tetikcisi: 'm_nisanci', m2_patlayici_kurye: 'm_drone',
  e2_demir_yargic: 'e_komutan', e2_simsek_muhafizi: 'e_dev_robot', e2_tarikat_basrahibi: 'e_buyucu',
  e2_kovan_muhafizi: 'e_dev_robot', e2_cag_sovalyesi: 'e_golge_sovalye', e2_bosluk_kahini: 'e_buyucu',
  e2_kizil_patron: 'e_komutan', e2_hurda_mekanik: 'e_dev_robot',
  b2_zaman_yilani: 'b_zaman_bekcisi', b2_dunya_yiyen: 'b_robot_imparator', b2_kara_sancak: 'b_golge_lordu',
  b2_bosluk_titani: 'b_hiclik_yildizi', b2_kovan_imparatorice: 'b_bocek_kralice', b2_firtina_devi: 'b_lav_titan',
  b2_kristal_ejder: 'b_kristal_dev', b2_boyut_soytari: 'b_golge_lordu', b2_dusmus_savasci: 'b_golge_lordu',
  b2_kadim_hukumdar: 'b_kristal_dev',
});
export const ARENA_ALT = Object.freeze({
  gemi: 'uzay', lab: 'ussu', harabe: 'sehir', gezegen: 'buzul', tapinak: 'zaman',
  kozmos: 'hiclik', kapi: 'zaman', savas: 'arena', kristalg: 'orman', karadelik: 'hiclik',
});

/** class shard chest item id (economy-v2 owns the item definitions). */
export function classChest(cls) { return 'sandik_sinif_' + cls; }

export const FLAGS = Object.freeze({
  s2_saniye_1: 'Kayıp Saniye I bulundu (Durmuş Saat Kulesi).',
  s2_saniye_2: 'Kayıp Saniye II bulundu (Güneşin Gölgesi).',
  s2_saniye_3: 'Kayıp Saniye III bulundu (Paslı Kılıç).',
  s2_saniye_4: 'Kayıp Saniye IV bulundu (Sıfır Kilometre).',
  s2_saniye_5: 'Kayıp Saniye V bulundu (Kristal Kum).',
  s2_genc_valtor_kurtarildi: 'Ezelya\'da Genç Valtor kum selinden kurtarıldı.',
  s2_kumsaati_alindi: 'Ezelya\'da Kum Saati parçası Kumsaat\'a teslim edildi.',
  s2_kral: 'Demirtaç\'ta Kral Arslanbey\'in safı seçildi.',
  s2_isyan: 'Demirtaç\'ta Kızıl Ebru\'nun isyanı desteklendi.',
  s2_anacark_ozgur: 'Çarkkent\'te ANA-ÇARK\'ın insan çekirdeği özgür bırakıldı.',
  s2_anacark_yok: 'Çarkkent\'te ANA-ÇARK yok edildi.',
  s2_ihanet: 'Üstat Kumsaat\'ın Zaman Hırsızı olduğu ortaya çıktı.',
  s2_gelecek_uyari: 'Gelecekteki Komutan\'ın uyarısı dinlendi.',
  s2_ezelya_sirri: 'Kraliçe Seher, Kumsaat\'ın Ezelya\'dan ne çaldığını anlattı.',
  s2_iki_vektor: 'Vektör ve Vektör 2099 aynı savaşta omuz omuza çarpıştı.',
  s2_valtor_dost: 'Kronos Valtor ile geçici ittifak kuruldu.',
  s2_valtor_esir: 'Kronos Valtor Zaman Zindanı\'na kapatıldı.',
  s2_valtor_hatira: 'Valtor kendi geçmişiyle yüzleşti.',
  s2_kovan_kapani: 'Vızırana\'nın zaman kapanı kırıldı.',
  s2_son_bekci: 'Zamanın Sonsuz Bekçisi sınavı geçildi.',
});

// ------------------------------------------------------------------ NPCs
// model: ModelSpec (v1 part types) for cutscene rigs (humanoid.buildFromSpec). self: an existing hero with a costume tier
// (the hero's past / future self) — build with buildHero(HERO[self.heroId], self.costume).
export const NPCS = Object.freeze({
  n2_kumsaat: {
    id: 'n2_kumsaat', name: 'Üstat Kumsaat', title: 'Zaman Arşivi\'nin Bekçisi', role: 'mentor', era: 'simdi', color: '#e0b04a',
    desc: 'Zaman Arşivi\'ni yüzyıllardır koruduğunu söyleyen bilge saat ustası. Sakin sesi, kum taneleri gibi sayılmış sözleri vardır.',
    revealed: { name: 'Zaman Hırsızı', title: 'Çalınmış Yüzyılların Sahibi', color: '#7a5cff',
      desc: 'Ezelya\'nın ilk saat ustası. Çağlardan saniye çalıp kendi ömrüne ekleyen; Sonsuzluk Kum Saati\'nin kalbini isteyen hırsız.' },
    model: { body: 'slim', height: 1.85,
      colors: { primary: '#6b4a2a', secondary: '#e0b04a', accent: '#f3e2b0', skin: '#c99a72', glow: '#ffd37a', hair: '#d8d3c8' },
      parts: [{ type: 'robe', color: 'primary' }, { type: 'hood', color: 'secondary' }, { type: 'beard', color: 'hair' },
        { type: 'time_staff', side: 'R', color: 'secondary', glow: true }, { type: 'clock_halo', color: 'glow', glow: true }, { type: 'belt', color: 'accent' }] },
    revealedModel: { body: 'slim', height: 2.1,
      colors: { primary: '#1d1530', secondary: '#7a5cff', accent: '#e0b04a', skin: '#8a7a9a', glow: '#b49cff', hair: '#d8d3c8' },
      parts: [{ type: 'robe', color: 'primary' }, { type: 'mask_full', color: 'accent' }, { type: 'time_staff', side: 'R', color: 'secondary', glow: true },
        { type: 'clock_halo', color: 'glow', glow: true }, { type: 'aura', color: 'glow', glow: true }, { type: 'runes_orbit', color: 'glow', glow: true }] },
    voice: { pitch: 0.8, rate: 0.9 },
  },
  n2_genc_valtor: {
    id: 'n2_genc_valtor', name: 'Genç Valtor', title: 'Ezelya\'nın Çırak Saatçisi', role: 'self', era: 'kadim', color: '#d9a441',
    desc: 'Henüz tiran olmamış, kum saatlerini onarmayı seven meraklı bir çırak. Ustasına körü körüne inanıyor.',
    self: { heroId: 'valtor', costume: 'gecmis' }, voice: { pitch: 1.25, rate: 1.1 },
  },
  n2_seher: {
    id: 'n2_seher', name: 'Kraliçe Seher', title: 'Ezelya\'nın Güneş Kraliçesi', role: 'ally', era: 'kadim', color: '#ffb347',
    desc: 'Güneş saatleriyle yönetilen Ezelya\'nın kraliçesi. Halkının zamanını yıldızların gölgesiyle ölçer.',
    model: { body: 'athletic', height: 1.8,
      colors: { primary: '#f6c453', secondary: '#b5462f', accent: '#fff2c4', skin: '#a8714a', glow: '#ffdd77', hair: '#1c120c' },
      parts: [{ type: 'crown', color: 'primary', glow: true }, { type: 'robe', color: 'secondary' }, { type: 'cape', color: 'primary' },
        { type: 'staff', side: 'R', color: 'accent' }, { type: 'hair_long', color: 'hair' }, { type: 'light_prism', color: 'glow', glow: true }] },
    voice: { pitch: 1.1, rate: 0.95 },
  },
  n2_arslanbey: {
    id: 'n2_arslanbey', name: 'Kral Arslanbey', title: 'Demirtaç Krallığı\'nın Hükümdarı', role: 'ally', era: 'orta', color: '#c0392b',
    desc: 'Demirtaç\'ı kırk yıldır yöneten yaşlı kral. Cesur ama halkının açlığını görmeyecek kadar surlarına gömülmüş.',
    model: { body: 'heavy', height: 1.95,
      colors: { primary: '#8a8f99', secondary: '#c0392b', accent: '#e8c15a', skin: '#d1a17c', glow: '#ffcf6a', hair: '#b9b4ac' },
      parts: [{ type: 'crown', color: 'accent' }, { type: 'samurai_armor', color: 'primary' }, { type: 'cape', color: 'secondary' },
        { type: 'greatsword', side: 'R', color: 'primary' }, { type: 'beard', color: 'hair' }, { type: 'greaves', color: 'primary' }] },
    voice: { pitch: 0.75, rate: 0.9 },
  },
  n2_kizil_ebru: {
    id: 'n2_kizil_ebru', name: 'Kızıl Ebru', title: 'Demirtaç İsyancılarının Önderi', role: 'ally', era: 'orta', color: '#e74c3c',
    desc: 'Surların dışında aç kalan köylülerin sesi. Kızıl bir sancak ve iki kısa kılıçla kralın vergi kervanlarını basar.',
    model: { body: 'athletic', height: 1.72,
      colors: { primary: '#7a1f1f', secondary: '#e74c3c', accent: '#2d2d2d', skin: '#e0b08c', glow: '#ff7b5c', hair: '#a5281b' },
      parts: [{ type: 'hood', color: 'primary' }, { type: 'scarf', color: 'secondary' }, { type: 'daggers', side: 'both', color: 'accent' },
        { type: 'belt', color: 'accent' }, { type: 'banner_spear', side: 'L', color: 'secondary' }] },
    voice: { pitch: 1.15, rate: 1.1 },
  },
  n2_ana_cark: {
    id: 'n2_ana_cark', name: 'ANA-ÇARK', title: 'Çarkkent\'in Makine Meclisi', role: 'villain', era: 'gelecek', color: '#38e1ff',
    desc: '3077 yılında insanları "verimsiz" ilan eden makine zekâsı. Çekirdeğinde zincirlenmiş bir insan bilinci taşır.',
    model: { body: 'robot', height: 2.4,
      colors: { primary: '#2b3340', secondary: '#38e1ff', accent: '#9aa4b5', skin: '#5a6575', glow: '#38e1ff' },
      parts: [{ type: 'helmet_full', color: 'primary' }, { type: 'chest_gem', color: 'glow', glow: true }, { type: 'plates_orbit', color: 'accent' },
        { type: 'glow_lines', color: 'glow', glow: true }, { type: 'eyes_glow', color: 'glow', glow: true }, { type: 'shoulder_pads', color: 'accent' }] },
    voice: { pitch: 0.6, rate: 1.0 },
  },
  n2_lale: {
    id: 'n2_lale', name: 'Lale Pasdemir', title: 'Çarkkent Direnişi\'nin Lideri', role: 'ally', era: 'gelecek', color: '#7bd389',
    desc: 'Hurdalardan silah yapan, makinelerin altında büyümüş inatçı bir mühendis. Zaman yolcularına ilk inanan o olur.',
    model: { body: 'slim', height: 1.68,
      colors: { primary: '#3d4a3a', secondary: '#7bd389', accent: '#c9a227', skin: '#c48a66', glow: '#9dff3a', hair: '#2a1b12' },
      parts: [{ type: 'goggles', color: 'accent' }, { type: 'backpack', color: 'primary' }, { type: 'rifle', side: 'R', color: 'accent' },
        { type: 'gauntlets', color: 'primary' }, { type: 'hair_bun', color: 'hair' }] },
    voice: { pitch: 1.1, rate: 1.15 },
  },
  n2_gelecek_komutan: {
    id: 'n2_gelecek_komutan', name: 'Gelecekteki Komutan', title: 'Yaşanmamış Bir Yarının Lideri', role: 'self', era: 'gelecek', color: '#9ad1ff',
    desc: 'NOVA LEJYON Komutanı\'nın, kaybedilmiş bir zaman çizgisinden gelen yaşlı ve yaralı hâli. Kumsaat\'ı tanıyan tek kişi.',
    model: { body: 'athletic', height: 1.82,
      colors: { primary: '#1f2b3d', secondary: '#9ad1ff', accent: '#e8c15a', skin: '#c99a72', glow: '#9ad1ff', hair: '#e5e5e5' },
      parts: [{ type: 'helmet_visor', color: 'primary' }, { type: 'cape_holo', color: 'glow', glow: true }, { type: 'chest_plate', color: 'primary' },
        { type: 'pistol', side: 'R', color: 'accent' }, { type: 'scarf', color: 'secondary' }, { type: 'eyes_glow', color: 'glow', glow: true }] },
    voice: { pitch: 0.85, rate: 0.92 },
  },
  n2_gecmis_titan: {
    id: 'n2_gecmis_titan', name: 'Genç Titan-X', title: 'Demirci Mucit', role: 'self', era: 'simdi', color: '#e8833a',
    desc: 'Titan-X\'in ilk zırhını garajda çekiçle döven, henüz kahraman olmamış genç hâli.',
    self: { heroId: 'titanx', costume: 'gecmis' }, voice: { pitch: 1.2, rate: 1.1 },
  },
});

// ------------------------------------------------------------------ builders
const KIND_OFF = (id) => (id[0] === 'b' ? 3 : id[0] === 'e' ? 2 : 0);
/** wave: { e:[[id, count, elite?], ...], boss?: id } */
function wavesOf(list, lv) {
  return list.map((w) => {
    const o = {
      enemies: (w.e || []).map(([id, count, elite]) => {
        const en = { id, level: lv + KIND_OFF(id), count: count || 1 };
        if (ENEMY_ALT[id]) en.alt = ENEMY_ALT[id];
        if (elite) en.elite = true;
        return en;
      }),
    };
    if (w.boss) { o.boss = { id: w.boss, level: lv + 3 }; if (ENEMY_ALT[w.boss]) o.boss.alt = ENEMY_ALT[w.boss]; }
    return o;
  });
}
/** stage: { arena, lv, w:[wave], obj, time, mods, heroes:[[heroId, costume?]], ally:{…}, anchor:{…} } */
function st(o) {
  const s = { arena: o.arena, enemyLevel: o.lv, waves: wavesOf(o.w || [], o.lv), objective: o.obj || 'kill' };
  if (ARENA_ALT[o.arena]) s.arenaAlt = ARENA_ALT[o.arena];
  if (o.time) s.timeLimit = o.time;
  if (o.mods) s.modifiers = o.mods;
  if (o.heroes) s.enemyHeroes = o.heroes.map(([heroId, costume, stars]) => {
    const h = { heroId, level: o.lv, stars: stars || Math.min(6, 2 + Math.floor((o.lv - 30) / 15)) };
    if (costume) h.costume = costume;
    return h;
  });
  if (o.ally) s.allyNpc = o.ally;
  if (o.anchor) s.anchor = o.anchor;
  // flag-dependent overrides (engine.stageVariant merges { ...stage, ...ifFlag[flag] } when the flag is set)
  if (o.ifFlag) {
    s.ifFlag = {};
    for (const [flag, ov] of Object.entries(o.ifFlag)) {
      const x = {};
      if (ov.ally) x.allyNpc = ov.ally;
      if (ov.mods) x.modifiers = ov.mods;
      if (ov.w) x.waves = wavesOf(ov.w, o.lv);
      s.ifFlag[flag] = x;
    }
  }
  return s;
}
// team power per enemy level (anchors ≈ engine.recPower: 3 heroes at that level / stars / tier × 0.8)
const REC = [[40, 8000], [50, 10400], [60, 14400], [70, 19400], [80, 21800], [90, 28300]];
function recPower(lv) {
  if (lv <= REC[0][0]) return REC[0][1];
  for (let i = 1; i < REC.length; i++) {
    const [l1, p1] = REC[i];
    if (lv <= l1) { const [l0, p0] = REC[i - 1]; return Math.round((p0 + (p1 - p0) * (lv - l0) / (l1 - l0)) / 100) * 100; }
  }
  return REC[REC.length - 1][1];
}
const ENERGY = { battle: 8, hero_quest: 8, choice: 8, multi: 10, escort: 9, defense: 9, survival: 9, boss: 12 };

function starsText(m) {
  const s0 = m.stages[0] || {};
  const surv = m.stages.every((s) => s.objective === 'survive');
  const lim = s0.timeLimit ? Math.round(s0.timeLimit * 0.5) : 90;
  const goal = m.type === 'escort' ? 'Korunan müttefik hayatta kalsın' : m.type === 'defense' ? 'Zaman Çapası ayakta kalsın'
    : m.type === 'survival' ? 'Süre bitene kadar dayan' : m.stages.length > 1 ? `${m.stages.length} aşamanın hepsini bitir` : 'Görevi tamamla';
  return [goal, 'Takımın toplam canı %20\'nin üzerinde kalsın',
    surv ? 'Takımın toplam canı %50\'nin üzerinde kalsın' : `${lim} saniye içinde, canın %50'nin üzerindeyken bitir`];
}

function rewardsOf(ch, lv, m, d) {
  const boss = m.type === 'boss';
  const hidden = !!m.hidden;
  const k = boss ? 1.6 : hidden ? 1.4 : m.stages.length > 1 ? 1.25 : 1;
  const first = {
    gold: Math.round((2000 + lv * 80) * k / 50) * 50,
    crystals: Math.round((20 + ch * 8) * (boss ? 2.5 : hidden ? 2 : 1)),
    xp: Math.round(lv * 40 * k),
    items: { bio_cip: 5 + ch, beceri_kitabi: 2 + (boss ? 3 : 0) },
  };
  if (boss || m.ending) first.items.tier_cekirdek = 1 + Math.floor(ch / 3);
  if (d.chest) first.items[classChest(d.chest)] = boss || m.ending ? 2 : 1;
  if (d.shards) first.shards = { ...d.shards };
  const repeat = { gold: Math.round(first.gold * 0.4 / 50) * 50, xp: Math.round(first.xp * 0.4), items: { bio_cip: 2 + Math.floor(ch / 2) } };
  if (d.shards) {
    const rs = {};
    for (const [id, n] of Object.entries(d.shards)) rs[id] = Math.max(1, Math.floor(n / 4));
    repeat.shards = rs;
  }
  if (boss) repeat.crystals = 5 + ch * 2;
  return { first, repeat };
}

/** mission def → Mission. d: { n, name, desc, type, lv, stages, unlock?, hidden?, reveal?, requires?, choice?, setFlags?, ending?,
 *  cutscene?, shards?, chest?, power? } */
function M(ch, d, prevId) {
  const id = `s2-${ch}-${d.n}`;
  const m = {
    id, name: d.name, desc: d.desc, type: d.type,
    stages: d.stages,
    unlock: d.unlock || (prevId ? { cleared: prevId } : { cleared: '6-8' }),
    energy: ENERGY[d.type] || 8,
    recPower: recPower(d.lv),
  };
  if (d.hidden) { m.hidden = true; m.reveal = d.reveal || m.unlock; }
  if (d.requires) m.requires = { ...d.requires };
  if (d.power) (m.requires ||= {}).minPower = Math.round(recPower(d.lv) * d.power * 0.85 / 10000) * 100; // hard gate ≈ 60-80 % of rec
  if (d.cutscene) m.cutscene = d.cutscene;
  if (d.choice) m.choice = d.choice;
  if (d.setFlags) m.setFlags = d.setFlags.slice();
  if (d.ending) m.ending = d.ending;
  m.rewards = rewardsOf(ch, d.lv, m, d);
  m.stars3 = starsText(m);
  return m;
}

/** cutscene helper: actors [[id, x, z, facingDeg, anim, costume?]], shots [{from, look, dur, lines, anims}] */
function cs(arena, actors, shots) {
  return {
    arena,
    actors: actors.map(([id, x, z, f, anim, costume]) => {
      const a = { id, pos: [x, z], facing: (f || 0) * Math.PI / 180, anim: anim || 'idle' };
      if (costume) a.costume = costume;
      return a;
    }),
    shots: shots.map((s) => {
      const o = { cam: { from: s.from, to: s.to || s.from, look: s.look || [0, 1.5, 0], dur: s.dur || 4 }, lines: s.lines || [] };
      if (s.anims) o.anims = s.anims;
      if (s.fx) o.fx = s.fx;
      return o;
    }),
  };
}

function chapter(ch, c) {
  const missions = [];
  let prev = c.prevFinal || null;
  for (const d of c.missions) {
    const m = M(ch, d, d.hidden ? null : prev);
    if (d.hidden && !d.unlock) m.unlock = m.reveal; // hidden missions unlock with their reveal condition
    missions.push(m);
    if (!d.hidden && !d.branch) prev = m.id;
  }
  return { id: `s2-${ch}`, num: ch, name: c.name, sub: c.sub, era: c.era, desc: c.desc, arena: c.arena, color: c.color,
    levels: c.levels, intro: c.intro, outro: c.outro, missions };
}

const C = (cls) => ({ cls: Array.isArray(cls) ? cls : [cls] });

// ================================================================== BÖLÜM 1 — Kırık Saniye (şimdiki zaman)
const CH1 = chapter(1, {
  name: 'Kırık Saniye', sub: 'Şimdi · Nova Şehri', era: 'simdi', arena: 'zaman', color: '#e0b04a', levels: [40, 46],
  desc: 'Konsey yenildi sanılırken Kronos Valtor Sonsuzluk Kum Saati\'ni kırdı. Saniyeler dağıldı; Nova Şehri\'nde saatler geri sayıyor.',
  intro: [
    L(NAR, 'Karanlık Konsey\'in yenilgisinden üç gün sonra, Nova Şehri\'ndeki bütün saatler aynı anda durdu.'),
    L('titanx', 'Atom saatleri bile donmuş. Bu bir arıza değil; birisi zamanın dişlilerini söküyor.'),
    L('akis', 'Kuantum ölçerim çıldırıyor. Zaman çizgisi tek bir noktadan çatlamış... Zaman Tapınağı\'ndan.'),
    L('valtor', 'Sonsuzluk Kum Saati artık yok. Her çağ kendi başının çaresine baksın, Lejyon!', 'smirk', 'R'),
    L('sancak', 'Valtor! Kaçmayı bıraktın, şimdi de zamanın kendisini mi yıkıyorsun?'),
  ],
  outro: [
    L(NAR, 'Devran düştü ama tapınağın dibinde dört çağa açılan dört kapı belirdi.'),
    L('n2_kumsaat', 'Dört Zaman Çapası dört çağa savruldu. Onları yeniden yerine koymazsak zaman çizgisi un ufak olur.'),
    L('vektor', 'Yani zaman yolculuğu mu yapıyoruz? Harika! Bilet parası da yok!'),
  ],
  missions: [
    { n: 1, name: 'Duran Şehir', type: 'battle', lv: 40,
      desc: 'Saatler durdu, sokaklarda bronz zırhlı Saat Nöbetçileri belirdi. Şehri temizle ve çatlağın kaynağını bul.',
      stages: [st({ arena: 'sehir', lv: 40, w: [{ e: [['m2_saat_nobetcisi', 4], ['m_zaman', 2]] }, { e: [['m2_saat_nobetcisi', 3], ['m2_kum_okcusu', 3]] }] })],
      shards: { g0089: 6 },
      cutscene: cs('sehir', [['titanx', -2, 0, 20, 'idle'], ['sancak', 2, 0, -20, 'idle'], ['m2_saat_nobetcisi', 0, 8, 180, 'taunt']], [
        { from: [0, 3, -9], to: [0, 2.2, -6], look: [0, 1.5, 4], dur: 4, lines: [L(NAR, 'Gece yarısı, Nova Şehri\'nin bütün saatleri on ikiyi gösterip dondu.'), L('titanx', 'Rüzgâr bile durdu. Havadaki yağmur damlaları asılı kaldı!')] },
        { from: [5, 2, 4], look: [0, 1.6, 8], dur: 3.5, lines: [L('m2_saat_nobetcisi', 'Bu saniye artık Kronos\'a ait. Geri çekilin!')], anims: { 2: 'taunt' } },
        { from: [0, 1.7, -3], look: [0, 1.6, 2], dur: 3, lines: [L('sancak', 'Lejyon, mevzilere! Zamanı geri alıyoruz!')], anims: { 0: 'team_pose', 1: 'team_pose' } },
      ]) },
    { n: 2, name: 'Donmuş Saniyeler', type: 'survival', lv: 41,
      desc: 'Zaman dalgaları geldikçe kahramanların donuyor. Dalgalar arasında hayatta kal ve sivillere kaçış yolu aç.',
      stages: [st({ arena: 'sehir', lv: 41, obj: 'survive', time: 75, mods: { enemySpd: 1.15, timeFreeze: { every: 14, duration: 2.5 } },
        w: [{ e: [['m2_saat_nobetcisi', 4], ['m_zaman', 3]] }, { e: [['m2_kum_okcusu', 4], ['e2_cag_sovalyesi', 1]] }] })],
      shards: { g0046: 6 } },
    { n: 3, name: 'Arşivin Bekçisi', type: 'battle', lv: 42,
      desc: 'Zaman Tapınağı\'nın altındaki Zaman Arşivi kuşatılmış. İçeride yaşlı bir saat ustası yardım istiyor.',
      stages: [st({ arena: 'zaman', lv: 42, w: [{ e: [['m2_kum_okcusu', 4], ['m_zaman', 3]] }, { e: [['e2_cag_sovalyesi', 1], ['m2_saat_nobetcisi', 4]] }] })],
      shards: { g0046: 6 },
      cutscene: cs('zaman', [['n2_kumsaat', 0, 4, 180, 'idle'], ['akis', -2, -1, 10, 'idle'], ['golge', 2, -1, -10, 'idle']], [
        { from: [0, 2, -6], look: [0, 1.6, 4], dur: 4, lines: [L('n2_kumsaat', 'Nihayet... Yüz yıldır bu arşivin kapısını kimse çalmamıştı.'), L('akis', 'Siz kimsiniz? Bu tapınakta yaşayan biri olduğunu bilmiyorduk.')] },
        { from: [2, 1.8, 2], look: [0, 1.7, 4], dur: 4, lines: [L('n2_kumsaat', 'Ben Kumsaat. Zamanın kayıtlarını tutarım. Valtor\'u durdurmak istiyorsanız, çağların haritası bende.')] },
        { from: [-3, 1.7, 0], look: [2, 1.6, -1], dur: 3, lines: [L('golge', 'Gölgesi... saniyede iki kez titredi. Garip bir ihtiyar.', 'focus')] },
      ]) },
    { n: 4, name: 'Kum Fırtınası', type: 'multi', lv: 43,
      desc: 'Kumsaat\'ın haritası tapınağın derinliklerini gösteriyor. İki salonu art arda geç; canın bir sonraki salona taşınır.',
      stages: [
        st({ arena: 'zaman', lv: 43, w: [{ e: [['m_zaman', 4], ['m2_kum_okcusu', 2]] }] }),
        st({ arena: 'tapinak', lv: 44, w: [{ e: [['m2_saat_nobetcisi', 4], ['e2_cag_sovalyesi', 1]] }, { e: [['m2_kum_okcusu', 5]] }] }),
      ],
      shards: { g0089: 8 } },
    { n: 5, name: 'Birinci Zaman Çapası', type: 'defense', lv: 44,
      desc: 'Kumsaat ilk Zaman Çapası\'nı tapınağa kurdu. Çapa dolana kadar onu Valtor\'un muhafızlarına karşı koru.',
      stages: [st({ arena: 'zaman', lv: 44, obj: 'survive', time: 90, anchor: { id: 'capa_1', name: 'Birinci Zaman Çapası', hp: 0.35 },
        w: [{ e: [['m2_saat_nobetcisi', 5], ['m_zaman', 3]] }, { e: [['e2_cag_sovalyesi', 2], ['m2_kum_okcusu', 3]] }] })],
      shards: { g0046: 8 }, chest: 'boyutlar' },
    { n: 6, name: 'Valtor\'un Gölgesi', type: 'battle', lv: 45, power: 70,
      desc: 'Kronos Valtor kendi zaman yankısını Lejyon\'un üzerine saldı. Yankıyı yen; gerçek Valtor çatlağın içinde izliyor.',
      stages: [st({ arena: 'zaman', lv: 45, heroes: [['valtor']], w: [{ e: [['m_zaman', 4]] }] })],
      shards: { valtor: 4 } },
    { n: 7, name: 'Yarık Koşusu', type: 'battle', lv: 45, requires: C(['boyutlar', 'hiz']),
      desc: 'Çatlaktan açılan yarık her saniye kapanıyor. Yarıkları ancak boyut geçişlerine dayanabilen ya da ışıktan hızlı biri aşabilir.',
      stages: [st({ arena: 'kapi', lv: 45, time: 120, w: [{ e: [['m2_bosluk_ruhu', 4], ['m_zaman', 3]] }, { e: [['e2_bosluk_kahini', 1], ['m2_saat_nobetcisi', 4]] }] })],
      shards: { g0119: 8 } },
    { n: 8, name: 'Devran\'ın Dönüşü', type: 'boss', lv: 46, power: 75,
      desc: 'Valtor, eski bekçisi Devran\'ı zamanın başka bir anından çekip getirdi. Önce muhafızları dağıt, sonra Devran\'ı düşür.',
      stages: [
        st({ arena: 'zaman', lv: 46, w: [{ e: [['e2_cag_sovalyesi', 2], ['m2_saat_nobetcisi', 4]] }] }),
        st({ arena: 'zaman', lv: 46, obj: 'boss', w: [{ e: [['m2_kum_okcusu', 3]], boss: 'b_zaman_bekcisi' }] }),
      ],
      shards: { g0046: 12, valtor: 6 }, chest: 'boyutlar',
      cutscene: cs('zaman', [['b_zaman_bekcisi', 0, 9, 180, 'skill_roar'], ['valtor', 3, 12, 200, 'idle'], ['sancak', 0, 0, 0, 'idle'], ['n2_kumsaat', -3, -2, 20, 'idle']], [
        { from: [0, 6, -4], to: [0, 4, 2], look: [0, 3, 9], dur: 4.5, lines: [L(NAR, 'Tapınağın kadranı tersine döndü. Kumların arasından devasa bir bekçi yükseldi.')], anims: { 0: 'skill_roar' } },
        { from: [5, 2, 8], look: [3, 2, 12], dur: 3.5, lines: [L('valtor', 'Devran, bu saniyeyi sonsuza dek tut. Kimse Kum Saati\'nin kalbine ulaşmamalı.', 'angry')] },
        { from: [-4, 1.8, -4], look: [-3, 1.7, -2], dur: 3.5, lines: [L('n2_kumsaat', 'Kalp... Demek o hâlâ bir yerde atıyor.', 'focus'), L('sancak', 'Ne dediniz, üstat?'), L('n2_kumsaat', 'Hiç. Savaşın, çocuklar!', 'smile')] },
      ]) },
    { n: 9, name: 'Kayıp Saniye I: Durmuş Saat Kulesi', type: 'survival', lv: 47, hidden: true,
      reveal: { stars: { id: 's2-1-2', n: 3 } }, setFlags: ['s2_saniye_1'], requires: C(['hiz', 'boyutlar']),
      desc: 'Donmuş Saniyeler\'i kusursuz geçince eski saat kulesinde parlayan bir kum tanesi gördün. Onu, durmaya devam eden zamanda koru.',
      stages: [st({ arena: 'sehir', lv: 47, obj: 'survive', time: 100, mods: { enemySpd: 1.25, enemyAtk: 1.1, timeFreeze: { every: 10, duration: 3 } },
        w: [{ e: [['m2_saat_nobetcisi', 5], ['m2_kum_okcusu', 3]] }, { e: [['e2_cag_sovalyesi', 2], ['m_zaman', 4]] }] })],
      shards: { g0010: 15 }, chest: 'hiz' },
  ],
});

// ================================================================== BÖLÜM 2 — Ezelya'nın Kum Sarayı (kadim çağ)
const CH2 = chapter(2, {
  name: 'Ezelya\'nın Kum Sarayı', sub: 'Kadim Çağ · Ezelya', era: 'kadim', arena: 'tapinak', color: '#ffb347', levels: [47, 53],
  prevFinal: 's2-1-8',
  desc: 'Dört bin yıl öncesi: güneş saatleriyle yönetilen Ezelya. Burada henüz kötü olmayan bir çırak, Genç Valtor yaşıyor.',
  intro: [
    L(NAR, 'Kapıdan geçtiklerinde güneş tam tepedeydi. Kumdan yapılmış kuleler, gölgeleriyle saati gösteriyordu.'),
    L('n2_kumsaat', 'Ezelya... Saat ustalığının doğduğu yer. Kayıtlarda buraya hiç gelmediğim yazar.'),
    L('n2_seher', 'Gökten düşen yabancılar! Ve sen... Usta Kumsaat? Sen otuz yıl önce kaybolmuştun!', 'surprised'),
    L('n2_kumsaat', 'Kraliçem beni biriyle karıştırıyor olmalı. Zaman yolculuğu yüzleri bulandırır.', 'smile'),
    L('golge', 'Yine o titreme. Gölgesi bir an iki kişiymiş gibi oldu.'),
  ],
  outro: [
    L(NAR, 'Kadim Hükümdar kuma karıştı; ikinci Zaman Çapası Ezelya\'nın güneş saatinde yerine oturdu.'),
    L('n2_seher', 'Gidiyorsunuz demek. Kumsaat\'a dikkat edin; benim tanıdığım Kumsaat hiç yaşlanmıyordu.'),
    L('n2_kumsaat', 'Bir sonraki çapa ortaçağda, Demirtaç Krallığı\'nda. Acele edin.'),
  ],
  missions: [
    { n: 1, name: 'Kum Kapısından Geçiş', type: 'battle', lv: 47,
      desc: 'Kapının öbür yanında Ezelya\'nın bronz muhafızları yabancıları istilacı sanıyor. Onları öldürmeden püskürt.',
      stages: [st({ arena: 'tapinak', lv: 47, w: [{ e: [['m_zaman', 4], ['m2_kum_okcusu', 3]] }, { e: [['m2_saat_nobetcisi', 4], ['e2_cag_sovalyesi', 1]] }] })],
      shards: { g0070: 6 },
      cutscene: cs('tapinak', [['n2_seher', 0, 7, 180, 'idle'], ['n2_kumsaat', -2, 0, 10, 'idle'], ['volkar', 2, 0, -10, 'idle']], [
        { from: [0, 8, -12], to: [0, 4, -6], look: [0, 2, 6], dur: 5, lines: [L(NAR, 'Kum fırtınası dağıldığında altın kubbeli bir şehir göründü: Ezelya.')] },
        { from: [3, 2, 4], look: [0, 1.8, 7], dur: 3.5, lines: [L('n2_seher', 'Muhafızlar! Kapıdan geleni güneşe çıkarmadan durdurun!', 'angry')] },
        { from: [-1, 1.7, -3], look: [1, 1.6, 1], dur: 3, lines: [L('volkar', 'Öldürmeden durduracağız. Bu çağın insanları düşmanımız değil.')] },
      ]) },
    { n: 2, name: 'Güneş Kraliçesi', type: 'hero_quest', lv: 48, requires: C(['tanrisal', 'efsanevi']),
      desc: 'Kraliçe Seher yabancılara ancak güneşin sınavını geçerlerse güvenecek. Kutsal ya da efsanevi bir kahraman sınavı yönetmeli.',
      stages: [st({ arena: 'tapinak', lv: 48, time: 150, w: [{ e: [['m2_saat_nobetcisi', 5]] }, { e: [['e2_cag_sovalyesi', 2], ['m_kristal', 3]] }] })],
      shards: { g0114: 8 } },
    { n: 3, name: 'Genç Çırak', type: 'escort', lv: 49,
      desc: 'Saat atölyesinde çalışan meraklı çırak, Genç Valtor, kum muhafızlarının hedefinde. Saray kapısı açılana kadar onu koru.',
      stages: [st({ arena: 'tapinak', lv: 49, obj: 'survive', time: 80,
        ally: { npc: 'n2_genc_valtor', heroId: 'valtor', costume: 'gecmis', name: 'Genç Valtor', level: 30, protect: true },
        w: [{ e: [['m2_kum_okcusu', 4], ['m_zaman', 4]] }, { e: [['m2_saat_nobetcisi', 4], ['e2_cag_sovalyesi', 1]] }] })],
      shards: { valtor: 5, g0070: 6 },
      cutscene: cs('tapinak', [['n2_genc_valtor', 0, 3, 180, 'idle', null], ['valtor', 6, 10, 210, 'idle'], ['akis', -2, 0, 20, 'idle']], [
        { from: [0, 1.6, -1], look: [0, 1.5, 3], dur: 4, lines: [L('n2_genc_valtor', 'Bu kum saati bozuk değil, sadece yanlış yüzyıla bakıyor! Ustam öyle dedi.', 'smile')] },
        { from: [-3, 1.8, -1], look: [0, 1.5, 3], dur: 3.5, lines: [L('akis', 'Bu çocuk... Valtor. Tiranın kendisi, ama henüz on dört yaşında.', 'surprised')] },
        { from: [4, 2.5, 6], look: [6, 1.8, 10], dur: 3.5, lines: [L('valtor', 'Geçmişimden uzak durun. O çocuk ustasına güvendiği için her şeyini kaybedecek.', 'angry')] },
      ]) },
    { n: 4, name: 'Volkanın Ağzı', type: 'battle', lv: 50,
      desc: 'Ezelya\'nın güneş ateşini besleyen yanardağa Valtor\'un yankıları sızdı. Kor Cüceleri ve lav kristallerini temizle.',
      stages: [st({ arena: 'volkan', lv: 50, w: [{ e: [['m_lav', 5], ['m_kristal', 2]] }, { e: [['m_lav', 4], ['e2_cag_sovalyesi', 2]] }] })],
      shards: { g0054: 8 } },
    { n: 5, name: 'İkinci Zaman Çapası', type: 'defense', lv: 51,
      desc: 'Güneş saatinin gölgesi doğru çizgiye gelene kadar çapayı koru. Gölge her dalgada biraz daha ilerliyor.',
      stages: [st({ arena: 'tapinak', lv: 51, obj: 'survive', time: 95, anchor: { id: 'capa_2', name: 'Güneş Saati Çapası', hp: 0.35 },
        w: [{ e: [['m2_saat_nobetcisi', 5], ['m2_kum_okcusu', 3]] }, { e: [['e2_cag_sovalyesi', 2], ['m_lav', 4]] }] })],
      shards: { g0114: 8 }, chest: 'tanrisal' },
    { n: 6, name: 'Kum Selinin Önünde', type: 'choice', lv: 52,
      desc: 'Saray çöküyor, bir kum seli atölyeyi yutmak üzere. Ya Genç Valtor\'u kurtaracaksın ya da Kumsaat\'ın istediği Kum Saati parçasını.',
      choice: { prompt: 'Kum seli iki yolu birden yutacak. Hangisine koşacaksın?', exclusive: true, options: [
        { text: 'Genç Valtor\'u kurtar', flag: 's2_genc_valtor_kurtarildi', desc: 'Çocuğu selden çekip çıkar. Kum Saati parçası kumlara gömülür; Kumsaat bundan hoşlanmayacak.' },
        { text: 'Kum Saati parçasını al', flag: 's2_kumsaati_alindi', desc: 'Parçayı ustana teslim et. Çocuk selden kendi başına kurtulmak zorunda kalır.' },
      ] },
      stages: [st({ arena: 'tapinak', lv: 52, obj: 'survive', time: 70, mods: { enemySpd: 1.1 },
        w: [{ e: [['m_zaman', 5], ['m2_kum_okcusu', 4]] }, { e: [['m2_saat_nobetcisi', 5]] }] })],
      shards: { g0070: 8 }, chest: 'tanrisal' },
    { n: 7, name: 'Kadim Hükümdarın Uyanışı', type: 'boss', lv: 53, power: 75,
      desc: 'Kum selinin altından Ezelya\'nın gömülü hükümdarı uyandı. Ordusunu dağıt, sonra taç giymiş devi düşür.',
      stages: [
        st({ arena: 'tapinak', lv: 53, w: [{ e: [['e2_cag_sovalyesi', 2], ['m_kristal', 4]] }] }),
        st({ arena: 'tapinak', lv: 53, obj: 'boss', w: [{ e: [['m_zaman', 3]], boss: 'b2_kadim_hukumdar' }] }),
      ],
      shards: { g0114: 12, g0054: 10 }, chest: 'efsanevi',
      cutscene: cs('tapinak', [['b2_kadim_hukumdar', 0, 10, 180, 'intro'], ['n2_seher', -4, 2, 30, 'idle'], ['bozkurt', 1, 0, 0, 'idle'], ['n2_kumsaat', 4, -1, -20, 'idle']], [
        { from: [0, 2, -2], to: [0, 7, 0], look: [0, 4, 10], dur: 5, lines: [L(NAR, 'Kumlar yarıldı; bin yıllık bir taht, üstünde oturan devle birlikte yükseldi.')], anims: { 0: 'skill_roar' } },
        { from: [-6, 1.8, 0], look: [-4, 1.7, 2], dur: 3.5, lines: [L('n2_seher', 'Kadim Hükümdar! Atalarımız onu zamanın dibine gömmüştü. Kim uyandırdı?', 'surprised')] },
        { from: [6, 1.8, -3], look: [4, 1.7, -1], dur: 3.5, lines: [L('n2_kumsaat', 'Kum seli... mezarı açmış olmalı.', 'neutral'), L('bozkurt', 'Mezar mı açıldı, yoksa biri mi açtı? Sonra konuşacağız, üstat.', 'focus')] },
      ]) },
    { n: 8, name: 'Kayıp Saniye II: Güneşin Gölgesi', type: 'battle', lv: 54, hidden: true,
      reveal: { all: [{ cleared: 's2-2-7' }, { flag: 's2_genc_valtor_kurtarildi' }] }, setFlags: ['s2_saniye_2'],
      desc: 'Kurtardığın Genç Valtor sana ustasının sakladığı bir kum tanesini gösterdi. Tanesi, güneş saatinin gölgesinde korunuyor.',
      stages: [st({ arena: 'tapinak', lv: 54, mods: { enemyHp: 1.2 }, w: [{ e: [['e2_cag_sovalyesi', 2], ['m2_saat_nobetcisi', 4]] }, { e: [['e2_bosluk_kahini', 1], ['m2_bosluk_ruhu', 4]] }] })],
      shards: { valtor: 8, g0035: 10 }, chest: 'boyutlar' },
    { n: 9, name: 'Kraliçenin Sırrı', type: 'hero_quest', lv: 54, hidden: true, requires: C(['tanrisal', 'buyucu']),
      reveal: { all: [{ cleared: 's2-2-7' }, { flag: 's2_kumsaati_alindi' }] }, setFlags: ['s2_ezelya_sirri'],
      desc: 'Kraliçe Seher, Kumsaat\'a verdiğin parçayı görünce seni gizlice çağırdı. Saray mahzenindeki muhafızları geçip sırrını dinle.',
      stages: [st({ arena: 'zaman', lv: 54, w: [{ e: [['m2_golge_rahibi', 4], ['m2_saat_nobetcisi', 3]] }, { e: [['e2_tarikat_basrahibi', 1], ['m2_kum_okcusu', 3]] }] })],
      shards: { g0045: 10 }, chest: 'buyucu' },
  ],
});

// ================================================================== BÖLÜM 3 — Demirtaç Kuşatması (ortaçağ krallığı)
const CH3 = chapter(3, {
  name: 'Demirtaç Kuşatması', sub: 'Ortaçağ · Demirtaç Krallığı', era: 'orta', arena: 'arena', color: '#c0392b', levels: [54, 60],
  prevFinal: 's2-2-7',
  desc: 'Taş surlu Demirtaç Krallığı Kara Sancak\'ın ordusuyla kuşatılmış; surların dışında ise aç halk isyanda. Üçüncü çapa burada.',
  intro: [
    L(NAR, 'Kapı bu kez sisli bir ormana açıldı. Uzakta, yüz kulesi olan bir kalenin üzerinde kara bir sancak dalgalanıyordu.'),
    L('samuray', 'Çelik, at teri ve korku kokusu. Bu çağı tanırım; her savaş birinin onuru için yapılır.'),
    L('n2_arslanbey', 'Yabancılar! Kılıcınız varsa surlara, yoksa ormana dönün!'),
    L('n2_kizil_ebru', 'Kralın surları sağlam, ama halkının karnı boş. Hangi taraftasınız, gökten düşenler?'),
    L('n2_kumsaat', 'Taraf tutmayın. Çapayı alın ve gidelim. Bu insanlar zaten yüz yıl önce öldü.', 'neutral'),
    L('sancak', 'Bu insanlar şu an, karşımızda yaşıyor üstat.', 'angry'),
  ],
  outro: [
    L(NAR, 'Kara Sancak devrildi. Üçüncü çapa kalenin kuyusunda mavi bir ışıkla parladı.'),
    L('n2_kumsaat', 'Üç çapa tamam. Sonuncusu geleceğin makine şehrinde, Çarkkent\'te.'),
    L('golge', 'Çapaları sen kuruyorsun ama hiçbiri sana dokunmuyor. Işıkları sende değil, çapalardan sana doğru akıyor.'),
  ],
  missions: [
    { n: 1, name: 'Sis Ormanında Varış', type: 'battle', lv: 54,
      desc: 'Ormanda Kara Sancak\'ın gölge avcıları devriye geziyor. Kaleye ulaşmadan önce yolu aç.',
      stages: [st({ arena: 'orman', lv: 54, w: [{ e: [['m2_golge_suikastci', 4], ['m2_kara_kuzgun', 3]] }, { e: [['m2_golge_rahibi', 3], ['e_golge_sovalye', 1]] }] })],
      shards: { g0013: 6 },
      cutscene: cs('orman', [['samuray', -1, 0, 10, 'idle'], ['n2_kizil_ebru', 3, 6, 200, 'taunt'], ['m2_kara_kuzgun', -3, 9, 170, 'idle']], [
        { from: [0, 5, -10], to: [0, 3, -5], look: [0, 2, 6], dur: 4.5, lines: [L(NAR, 'Sis, ağaçların arasında yavaşça kıvrılıyordu. Bir yerlerde kuzgunlar çığlık attı.')] },
        { from: [4, 1.8, 3], look: [3, 1.7, 6], dur: 3.5, lines: [L('n2_kizil_ebru', 'Kara Sancak\'ın kuzgunları! Kılıcınız keskinse kanıtlayın!', 'smirk')] },
      ]) },
    { n: 2, name: 'Turnuva Meydanı', type: 'hero_quest', lv: 55, requires: C(['savasci', 'efsanevi']),
      desc: 'Kral Arslanbey yabancıları ancak turnuvada ter dökerlerse dinleyecek. Bir kılıç ustası ya da efsane kahraman meydana çıkmalı.',
      stages: [st({ arena: 'arena', lv: 55, time: 140, w: [{ e: [['e2_cag_sovalyesi', 2]] }, { e: [['m2_cete_kabadayisi', 4], ['e2_cag_sovalyesi', 1]] }] })],
      shards: { g0004: 8 } },
    { n: 3, name: 'Kuşatma Kulesi', type: 'multi', lv: 56,
      desc: 'Kara Sancak\'ın tekerlekli kuşatma kulesi surlara dayandı. Önce kulenin dibini, sonra tepesini temizle.',
      stages: [
        st({ arena: 'harabe', lv: 56, w: [{ e: [['m2_golge_suikastci', 4], ['m2_cete_tetikcisi', 3]] }] }),
        st({ arena: 'arena', lv: 57, w: [{ e: [['e_golge_sovalye', 2], ['m2_golge_rahibi', 3]] }, { e: [['e2_tarikat_basrahibi', 1], ['m2_kara_kuzgun', 4]] }] }),
      ],
      shards: { g0013: 8 } },
    { n: 4, name: 'Taht mı, Halk mı?', type: 'choice', lv: 57,
      desc: 'Kral surları korumak için tahıl ambarlarını kilitledi; Ebru ambarı basmak istiyor. Kumsaat ise ikisini de bırakmanı söylüyor.',
      choice: { prompt: 'Demirtaç\'ın kaderi senin elinde. Kimin yanında savaşacaksın?', exclusive: true, options: [
        { text: 'Kral Arslanbey\'i destekle', flag: 's2_kral', desc: 'Surlar ayakta kalır, şövalyeler sana borçlanır. İsyancılar ise seni kralın kılıcı sayar.' },
        { text: 'Kızıl Ebru\'nun isyanına katıl', flag: 's2_isyan', desc: 'Ambarlar halka açılır, isyancılar seninle yürür. Kralın şövalyeleri ise sana kılıç çeker.' },
      ] },
      stages: [st({ arena: 'arena', lv: 57, w: [{ e: [['m2_cete_kabadayisi', 4], ['m2_golge_suikastci', 3]] }, { e: [['e2_kizil_patron', 1], ['m2_cete_tetikcisi', 3]] }] })],
      shards: { g0017: 8 }, chest: 'savasci' },
    { n: 5, name: 'Kralın Muhafızlarıyla', type: 'defense', lv: 58, hidden: true, branch: true,
      reveal: { flag: 's2_kral' }, unlock: { all: [{ cleared: 's2-3-4' }, { flag: 's2_kral' }] },
      desc: 'Kralın safındasın. Şövalyelerle birlikte kale kapısını, kapı kırılana kadar gelen gölge dalgalarına karşı tut.',
      stages: [st({ arena: 'arena', lv: 58, obj: 'survive', time: 90, mods: { heroDef: 1.1 }, anchor: { id: 'kale_kapisi', name: 'Demirtaç Kale Kapısı', hp: 0.4 },
        ally: { npc: 'n2_arslanbey', name: 'Kral Arslanbey', level: 58 },
        w: [{ e: [['m2_golge_suikastci', 5], ['m2_kara_kuzgun', 3]] }, { e: [['e_golge_sovalye', 2], ['m2_golge_rahibi', 3]] }] })],
      shards: { g0004: 10 } },
    { n: 6, name: 'İsyancıların Yolu', type: 'escort', lv: 58, hidden: true, branch: true,
      reveal: { flag: 's2_isyan' }, unlock: { all: [{ cleared: 's2-3-4' }, { flag: 's2_isyan' }] },
      desc: 'İsyanın safındasın. Kızıl Ebru tahıl arabalarını köylere ulaştırırken kralın ve Kara Sancak\'ın askerleri yolu kesiyor.',
      stages: [st({ arena: 'orman', lv: 58, obj: 'survive', time: 85,
        ally: { npc: 'n2_kizil_ebru', name: 'Kızıl Ebru', level: 58, protect: true },
        w: [{ e: [['e2_cag_sovalyesi', 2], ['m2_saat_nobetcisi', 3]] }, { e: [['m2_golge_suikastci', 4], ['e_golge_sovalye', 1]] }] })],
      shards: { g0013: 10 } },
    { n: 7, name: 'Üçüncü Zaman Çapası', type: 'defense', lv: 59,
      unlock: { any: [{ cleared: 's2-3-5' }, { cleared: 's2-3-6' }] },
      desc: 'Çapa kalenin kuyusuna indirildi. Kara Sancak\'ın rahipleri kuyuyu lanetlemeye çalışırken çapayı koru.',
      stages: [st({ arena: 'harabe', lv: 59, obj: 'survive', time: 100, anchor: { id: 'capa_3', name: 'Kuyu Çapası', hp: 0.35 },
        w: [{ e: [['m2_golge_rahibi', 4], ['m2_golge_suikastci', 4]] }, { e: [['e2_tarikat_basrahibi', 1], ['e_golge_sovalye', 2]] }] })],
      shards: { g0017: 8 }, chest: 'savasci' },
    { n: 8, name: 'Kara Sancak', type: 'boss', lv: 60, power: 78, unlock: { cleared: 's2-3-7' },
      desc: 'Önce Kara Sancak\'ın düşmüş şampiyonu Kırıkkanat, sonra sancağın efendisi. İki düello, tek can barı.',
      stages: [
        st({ arena: 'arena', lv: 60, obj: 'boss', w: [{ e: [['m2_kara_kuzgun', 3]], boss: 'b2_dusmus_savasci' }] }),
        st({ arena: 'harabe', lv: 60, obj: 'boss', w: [{ e: [['m2_golge_rahibi', 3]], boss: 'b2_kara_sancak' }] }),
      ],
      shards: { g0004: 12, g0017: 12 }, chest: 'efsanevi',
      cutscene: cs('arena', [['b2_kara_sancak', 0, 11, 180, 'intro'], ['b2_dusmus_savasci', -3, 8, 170, 'idle'], ['samuray', 0, 0, 0, 'idle'], ['n2_arslanbey', -4, -1, 20, 'idle'], ['n2_kizil_ebru', 4, -1, -20, 'idle']], [
        { from: [0, 3, -6], to: [0, 5, -2], look: [0, 3, 11], dur: 4.5, lines: [L(NAR, 'Kara bir sancak yere saplandı; meydanı ölü bir sessizlik kapladı.')], anims: { 0: 'skill_roar' } },
        { from: [-2, 2, 5], look: [-3, 1.8, 8], dur: 3.5, lines: [L('b2_dusmus_savasci', 'Bir zamanlar bu kralın şövalyesiydim. Şimdi zaman beni sancağa bağladı.', 'hurt')] },
        { from: [0, 1.7, -3], look: [0, 1.6, 2], dur: 3.5, lines: [L('samuray', 'Bağın koparsın, düşmüş kardeş. Düellonu dürüstçe kazanacağım.', 'focus')], anims: { 2: 'taunt' } },
      ]) },
    { n: 9, name: 'Kayıp Saniye III: Paslı Kılıç', type: 'battle', lv: 61, hidden: true,
      reveal: { stars: { id: 's2-3-8', n: 3 } }, setFlags: ['s2_saniye_3'], requires: { ...C(['savasci', 'efsanevi']), teamSize: 3 },
      desc: 'Kara Sancak\'ın kılıcının pasında bir saniye donmuş. Kılıcı onu yeniden ele geçirmek isteyen gölge şövalyelerinden koru.',
      stages: [st({ arena: 'arena', lv: 61, mods: { enemyAtk: 1.15 }, w: [{ e: [['e_golge_sovalye', 2], ['e2_cag_sovalyesi', 2]] }, { e: [['e2_tarikat_basrahibi', 2], ['m2_golge_suikastci', 4]] }] })],
      shards: { g0177: 12 }, chest: 'savasci' },
  ],
});

// ================================================================== BÖLÜM 4 — Çarkkent 3077 (makine geleceği)
const CH4 = chapter(4, {
  name: 'Çarkkent 3077', sub: 'Gelecek · Makine Meclisi', era: 'gelecek', arena: 'lab', color: '#38e1ff', levels: [61, 67],
  prevFinal: 's2-3-8',
  desc: 'Bin yıl sonrası: insanları verimsiz ilan eden ANA-ÇARK\'ın yönettiği paslı metropol. Burada Vektör\'ün yaşlı hâli de var.',
  intro: [
    L(NAR, 'Gökyüzü pas rengiydi. Kuleler insan için değil, makineler için yapılmıştı; merdivenleri yoktu.'),
    L('n2_ana_cark', 'Zaman sapması algılandı. Organik birimler: verimsiz. Silinme sırası başlatılıyor.'),
    L('n2_lale', 'Buraya! Yeraltına! Hurdalardan başka saklanacak yer kalmadı.'),
    L('vektor', 'Bu duvar yazısı... "V. buradaydı - 2099". Benim imzam bu!', 'surprised'),
    L('n2_kumsaat', 'Gelecek değişmeye açıktır. Çapayı kurduğumuzda bu şehir de düzelecek.', 'smile'),
  ],
  outro: [
    L(NAR, 'Öğütgeç durdu; dördüncü çapa Çarkkent\'in kalbine kilitlendi. Dört çağ yeniden aynı ritimde atmaya başladı.'),
    L('n2_kumsaat', 'Mükemmel. Dört çapa, dört kapı... ve hepsi Arşiv\'e bağlı. Şimdi eve dönme vakti.', 'smirk'),
    L('vektor99', 'Eve dönmeden önce şunu bilin: benim zamanımda Kumsaat adında bir arşivci hiç olmadı.', 'focus'),
  ],
  missions: [
    { n: 1, name: 'Paslı Gökyüzü', type: 'battle', lv: 61,
      desc: 'Kapı bir hurda tepesine açıldı. Silme birimleri seni bulmadan önce Demir Lejyon\'un gelecekteki bekçilerini sustur.',
      stages: [st({ arena: 'harabe', lv: 61, w: [{ e: [['m2_kalkan_birimi', 4], ['m2_tamir_dronu', 2]] }, { e: [['m2_kivilcim_topcusu', 4], ['m_drone', 3]] }] })],
      shards: { g0067: 6 },
      cutscene: cs('harabe', [['n2_lale', 2, 3, 200, 'idle'], ['vektor', -1, 0, 20, 'idle'], ['n2_ana_cark', 0, 14, 180, 'idle']], [
        { from: [0, 12, -6], to: [0, 6, 0], look: [0, 6, 14], dur: 5, lines: [L(NAR, 'Şehrin ortasında, bulutlara değen bir göz gibi dönen tek bir makine vardı.')] },
        { from: [0, 4, 8], look: [0, 5, 14], dur: 3.5, lines: [L('n2_ana_cark', 'Yeni organik izler. Hesaplama: 47 saniye içinde etkisiz hâle getirilecekler.')] },
        { from: [-2, 1.7, -2], look: [2, 1.6, 3], dur: 3, lines: [L('n2_lale', '47 saniye mi? Bize 46\'sı yeter. Koşun!', 'shout')] },
      ]) },
    { n: 2, name: 'Direniş Sığınağı', type: 'defense', lv: 62,
      desc: 'Lale\'nin yeraltı sığınağının kapısı delinmek üzere. Kalkan jeneratörü yeniden şarj olana kadar girişi tut.',
      stages: [st({ arena: 'ussu', lv: 62, obj: 'survive', time: 90, anchor: { id: 'siginak', name: 'Sığınak Kalkan Jeneratörü', hp: 0.4 },
        ally: { npc: 'n2_lale', name: 'Lale Pasdemir', level: 62 },
        w: [{ e: [['m2_kalkan_birimi', 5], ['m2_kivilcim_topcusu', 3]] }, { e: [['e2_simsek_muhafizi', 1], ['m_drone', 4]] }] })],
      shards: { g0039: 8 } },
    { n: 3, name: 'Yarının Koşucusu', type: 'battle', lv: 63, requires: C(['hiz', 'teknolojik']),
      desc: 'ANA-ÇARK, Vektör 2099\'un hızını kendi kablolarına bağlamış. Onu yen ve bağlantıyı kopar; hızına ancak bir hız ustası ya da bir mühendis yetişebilir.',
      stages: [st({ arena: 'lab', lv: 63, heroes: [['vektor99', null, 4]], w: [{ e: [['m2_tamir_dronu', 3], ['m_drone', 3]] }] })],
      shards: { vektor99: 5, g0208: 8 },
      cutscene: cs('lab', [['vektor99', 0, 8, 180, 'idle'], ['vektor', 0, 0, 0, 'idle'], ['n2_lale', 3, -1, -30, 'idle']], [
        { from: [0, 1.8, 3], look: [0, 1.6, 8], dur: 4, lines: [L('vektor99', 'Kod: koşucu. Görev: organik izleri hızla temizle.', 'neutral')] },
        { from: [2, 1.7, -2], look: [0, 1.6, 4], dur: 4, lines: [L('vektor', 'Ben... yaşlanmışım. Ve sıkıcı olmuşum! Kendine gel, ihtiyar!', 'angry')] },
      ]) },
    { n: 4, name: 'Veri Kalesi', type: 'multi', lv: 64,
      desc: 'ANA-ÇARK\'ın çekirdeğine giden üç güvenlik halkası var. Hepsini art arda geç; araları yok, canın taşınır.',
      stages: [
        st({ arena: 'lab', lv: 64, w: [{ e: [['m2_kalkan_birimi', 4], ['m2_tamir_dronu', 2]] }] }),
        st({ arena: 'ussu', lv: 64, w: [{ e: [['m2_kivilcim_topcusu', 4], ['e2_simsek_muhafizi', 1]] }] }),
        st({ arena: 'lab', lv: 65, w: [{ e: [['e2_demir_yargic', 1], ['e2_hurda_mekanik', 1], ['m_drone', 3]] }] }),
      ],
      shards: { g0039: 10 }, chest: 'teknolojik' },
    { n: 5, name: 'Makine Meclisi', type: 'choice', lv: 65,
      desc: 'ANA-ÇARK\'ın çekirdeğinde zincirli bir insan bilinci var: şehrin ilk mühendisi. Onu özgür bırakırsan makineler ne yapacak bilinmez.',
      choice: { prompt: 'ANA-ÇARK\'ın çekirdeği önünde. Ne yapacaksın?', exclusive: true, options: [
        { text: 'İnsan çekirdeğini özgür bırak', flag: 's2_anacark_ozgur', desc: 'Makine zekâsı vicdanına kavuşur. Belki bir gün sana yardım eder; ama makinelerin bir kısmı ona isyan eder.' },
        { text: 'ANA-ÇARK\'ı tamamen yok et', flag: 's2_anacark_yok', desc: 'Şehir makinelerden kurtulur, insanlar seni kahraman ilan eder. Ama başsız kalan Demir Lejyon kalıntıları seni avlayacak.' },
      ] },
      stages: [st({ arena: 'lab', lv: 65, w: [{ e: [['e2_demir_yargic', 1], ['m2_kalkan_birimi', 4]] }, { e: [['e2_simsek_muhafizi', 2], ['m2_tamir_dronu', 3]] }] })],
      shards: { g0067: 8 }, chest: 'teknolojik' },
    { n: 6, name: 'Dördüncü Zaman Çapası', type: 'survival', lv: 66,
      desc: 'Çapa kurulurken ANA-ÇARK\'ın son savunması zamanı dondurmaya başladı. Donma aralıklarında ayakta kal.',
      stages: [st({ arena: 'uzay', lv: 66, obj: 'survive', time: 100, mods: { enemySpd: 1.2, timeFreeze: { every: 12, duration: 3 } },
        anchor: { id: 'capa_4', name: 'Çarkkent Çapası', hp: 0.35 },
        w: [{ e: [['m2_kalkan_birimi', 5], ['m_drone', 4]] }, { e: [['e2_simsek_muhafizi', 1], ['e2_hurda_mekanik', 1], ['m2_kivilcim_topcusu', 3]] }] })],
      shards: { g0208: 10 } },
    { n: 7, name: 'Öğütgeç', type: 'boss', lv: 67, power: 80,
      desc: 'Şehrin çöp yakma makinesi Öğütgeç, ANA-ÇARK\'ın son emriyle uyandı. Önce yargıçları, sonra şehri yiyen makineyi durdur.',
      stages: [
        st({ arena: 'ussu', lv: 67, w: [{ e: [['e2_demir_yargic', 1], ['e2_simsek_muhafizi', 1], ['m2_tamir_dronu', 3]] }] }),
        st({ arena: 'harabe', lv: 67, obj: 'boss', w: [{ e: [['m2_kalkan_birimi', 3]], boss: 'b2_dunya_yiyen' }] }),
      ],
      shards: { g0039: 12, g0065: 10 }, chest: 'teknolojik',
      cutscene: cs('harabe', [['b2_dunya_yiyen', 0, 12, 180, 'intro'], ['n2_lale', -3, 0, 20, 'idle'], ['titanx', 2, 0, -10, 'idle']], [
        { from: [0, 2, -3], to: [0, 9, 2], look: [0, 5, 12], dur: 5, lines: [L(NAR, 'Yer sarsıldı. Hurda dağının altından dişli çeneleri olan bir makine sürünerek çıktı.')], anims: { 0: 'skill_roar' } },
        { from: [-5, 1.8, -2], look: [-3, 1.7, 0], dur: 3.5, lines: [L('n2_lale', 'Öğütgeç! Annemin atölyesini o yedi. Bugün ben onu yiyeceğim.', 'angry')] },
        { from: [4, 2, -3], look: [2, 1.8, 0], dur: 3.5, lines: [L('titanx', 'Zırhı katman katman. Bir aşamada yıkılmaz; parçalayarak gideceğiz.', 'focus')] },
      ]) },
    { n: 8, name: 'İki Vektör', type: 'hero_quest', lv: 68, hidden: true, requires: { heroes: ['vektor', 'vektor99'] },
      reveal: { all: [{ cleared: 's2-4-3' }, { hero: 'vektor' }, { hero: 'vektor99' }] }, setFlags: ['s2_iki_vektor'],
      desc: 'Geçmişin ve geleceğin Vektör\'ü aynı takımda. Çarkkent\'in hız pistinde iki koşucunun birlikte neler yapabileceğini göster.',
      stages: [st({ arena: 'savas', lv: 68, time: 120, w: [{ e: [['m_drone', 6], ['m2_patlayici_kurye', 3]] }, { e: [['e2_simsek_muhafizi', 2], ['m2_tamir_dronu', 3]] }] })],
      shards: { vektor99: 10, vektor: 10 }, chest: 'hiz' },
    { n: 9, name: 'Kayıp Saniye IV: Sıfır Kilometre', type: 'survival', lv: 68, hidden: true,
      reveal: { stars: { id: 's2-4-6', n: 3 } }, setFlags: ['s2_saniye_4'], requires: C(['teknolojik', 'hiz']),
      desc: 'Çarkkent\'in ilk fabrikasında hiç çalışmamış bir saat var; içinde bir saniye saklı. Fabrika seni içeride tutmak için zamanı dondururken dayan.',
      stages: [st({ arena: 'lab', lv: 68, obj: 'survive', time: 110, mods: { enemySpd: 1.3, enemyAtk: 1.1, timeFreeze: { every: 10, duration: 3 } },
        w: [{ e: [['m2_kalkan_birimi', 5], ['m2_kivilcim_topcusu', 4]] }, { e: [['e2_demir_yargic', 1], ['e2_hurda_mekanik', 1], ['m_drone', 4]] }] })],
      shards: { g0018: 12 }, chest: 'teknolojik' },
  ],
});

// ================================================================== BÖLÜM 5 — Saatlerin Ardındaki El (ihanet)
const CH5 = chapter(5, {
  name: 'Saatlerin Ardındaki El', sub: 'Şimdi · Zaman Arşivi', era: 'simdi', arena: 'zaman', color: '#7a5cff', levels: [68, 74],
  prevFinal: 's2-4-7',
  desc: 'Dört çapa yerinde ama zaman düzelmiyor; aksine Arşiv\'e akıyor. Lejyon\'un en güvendiği rehber, maskesini düşürmek üzere.',
  intro: [
    L(NAR, 'Arşiv\'e döndüklerinde dört çapanın ışığı tek bir noktada birleşiyordu: Kumsaat\'ın asasında.'),
    L('akis', 'Ölçümler ters. Çapalar zaman çizgisini onarmıyor, ondan saniye emiyor!', 'surprised'),
    L('n2_kumsaat', 'Ah, Profesör. Hep fazla meraklıydın.', 'smirk'),
    L('n2_kumsaat', 'Ezelya\'nın ilk saat ustası benim. Valtor\'a her şeyi ben öğrettim; ama Kum Saati\'nin kalbini benden saklayan da o oldu.', 'angry'),
    L('sancak', 'Demek Zaman Hırsızı... sensin.', 'angry'),
  ],
  outro: [
    L(NAR, 'Çağyutan geri çekildi; Kumsaat çalınmış yüzyıllarıyla birlikte Zamanın Dışı\'na kaçtı.'),
    L('valtor', 'Gördünüz mü? Kum Saati\'ni o kalbe ulaşmasın diye kırdım. Kırmasaydım şimdi zamanın tek sahibi o olurdu.', 'neutral'),
    L('titanx', 'Senin yöntemin de milyonlarca saniyeyi paramparça etti, Valtor.'),
  ],
  missions: [
    { n: 1, name: 'Çapaların Şarkısı', type: 'battle', lv: 68,
      desc: 'Arşiv\'e dönüş yolunda çapalardan sızan zaman tortuları canlanıp saldırıyor. Şehrin saat kuleleri arasında onları temizle.',
      stages: [st({ arena: 'sehir', lv: 68, w: [{ e: [['m2_saat_nobetcisi', 5], ['m2_bosluk_ruhu', 3]] }, { e: [['e2_cag_sovalyesi', 2], ['m2_kum_okcusu', 3]] }] })],
      shards: { g0093: 6 },
      cutscene: cs('sehir', [['akis', -2, 0, 15, 'idle'], ['golge', 2, 0, -15, 'idle'], ['n2_kumsaat', 0, 6, 180, 'idle'], ['m2_saat_nobetcisi', 4, 10, 200, 'taunt']], [
        { from: [0, 6, -8], to: [0, 3, -4], look: [0, 3, 8], dur: 4.5, lines: [L(NAR, 'Nova Şehri\'nin saat kuleleri yeniden çalışıyordu; ama yelkovanlar geriye, Arşiv\'e doğru dönüyordu.')] },
        { from: [-3, 1.8, -1], look: [0, 1.7, 6], dur: 4, lines: [L('akis', 'Üstat, çapaların frekansı sizin asanızla aynı. Bunu nasıl açıklarsınız?', 'focus'), L('n2_kumsaat', 'Arşiv\'de konuşalım, Profesör. Burada kulak çok.', 'neutral')] },
        { from: [3, 2, 4], look: [4, 1.8, 10], dur: 3, lines: [L('m2_saat_nobetcisi', 'Tortular uyanıyor. Efendinin zamanı yakın!')], anims: { 3: 'taunt' } },
      ]) },
    { n: 2, name: 'Arşivin Karanlık Odası', type: 'hero_quest', lv: 69, requires: C('boyutlar'),
      desc: 'Arşiv\'in haritalarda olmayan bir odası var; ancak boyutlar arası bir kahraman kilidini çözebilir. İçeride gölgeler bekliyor.',
      stages: [st({ arena: 'kapi', lv: 69, w: [{ e: [['m2_golge_rahibi', 4], ['m2_bosluk_ruhu', 3]] }, { e: [['e2_bosluk_kahini', 1], ['m2_hiclik_sifacisi', 2], ['m2_golge_suikastci', 3]] }] })],
      shards: { g0093: 8 } },
    { n: 3, name: 'Maske Düşüyor', type: 'battle', lv: 70, setFlags: ['s2_ihanet'],
      desc: 'Kumsaat gerçek yüzünü gösterdi ve Arşiv\'in muhafızlarını Lejyon\'a çevirdi. Sağ çık ve onun neyi çaldığını öğren.',
      stages: [st({ arena: 'zaman', lv: 70, mods: { enemyAtk: 1.1 }, w: [{ e: [['m2_saat_nobetcisi', 5], ['e2_cag_sovalyesi', 1]] }, { e: [['e2_cag_sovalyesi', 2], ['m2_kum_okcusu', 4]] }] })],
      shards: { g0010: 8 }, chest: 'boyutlar',
      cutscene: cs('zaman', [['n2_kumsaat', 0, 6, 180, 'skill_cast'], ['akis', -2, 0, 15, 'idle'], ['sancak', 2, 0, -15, 'idle'], ['golge', 0, -1, 0, 'idle']], [
        { from: [0, 1.8, 1], look: [0, 1.8, 6], dur: 4, lines: [L('n2_kumsaat', 'Dört çapa, dört çağdan bin yıl. Hepsini bana siz getirdiniz, kahramanlar.', 'smirk')], anims: { 0: 'skill_cast' } },
        { from: [-3, 2, -2], look: [0, 1.6, 6], dur: 3.5, lines: [L('golge', 'Gölgen iki kişiydi çünkü sen iki çağda birden yaşıyorsun. Çalınmış zamanla.', 'angry')] },
        { from: [0, 4, 2], to: [0, 2.5, 4], look: [0, 2, 6], dur: 4.5, lines: [L(NAR, 'Kumsaat\'ın cübbesi yanıp kül oldu. Altından mor kadranlarla dolu bir maske çıktı.'), L('n2_kumsaat', 'Bana artık Zaman Hırsızı diyebilirsiniz.', 'angry')], fx: [{ kind: 'pillar', at: 0, color: '#7a5cff' }] },
      ]) },
    { n: 4, name: 'Çalınan Saniyeler', type: 'survival', lv: 71, requires: C(['hiz', 'boyutlar', 'tanrisal']),
      desc: 'Hırsız, Lejyon\'un saniyelerini çalıyor; her dondurma daha uzun sürüyor. Arşiv kapısı açılana kadar dayan.',
      stages: [st({ arena: 'zaman', lv: 71, obj: 'survive', time: 110, mods: { enemySpd: 1.25, timeFreeze: { every: 11, duration: 3.5 } },
        w: [{ e: [['m2_saat_nobetcisi', 5], ['m2_kum_okcusu', 4]] }, { e: [['e2_cag_sovalyesi', 2], ['m2_bosluk_ruhu', 4]] }] })],
      shards: { g0093: 10 } },
    { n: 5, name: 'Kendi Geçmişini Koru', type: 'escort', lv: 72,
      desc: 'Hırsız kahramanların geçmişini silerek onları yok etmek istiyor. İlk hedefi garajında zırh döven Genç Titan-X. Onu koru.',
      stages: [st({ arena: 'sehir', lv: 72, obj: 'survive', time: 90,
        ally: { npc: 'n2_gecmis_titan', heroId: 'titanx', costume: 'gecmis', name: 'Genç Titan-X', level: 40, protect: true },
        w: [{ e: [['m2_golge_suikastci', 4], ['m2_saat_nobetcisi', 4]] }, { e: [['e2_cag_sovalyesi', 2], ['m2_bosluk_ruhu', 3]] }] })],
      shards: { titanx: 6, g0067: 8 },
      cutscene: cs('sehir', [['n2_gecmis_titan', 0, 3, 180, 'idle'], ['titanx', 0, 0, 0, 'idle']], [
        { from: [2, 1.6, 0], look: [0, 1.5, 3], dur: 4, lines: [L('n2_gecmis_titan', 'Siz kimsiniz? Bu zırh benim! Daha eldiveni bile bitmedi!', 'surprised')] },
        { from: [-2, 1.7, 5], look: [0, 1.6, 0], dur: 4, lines: [L('titanx', 'Eldiveni sol elden başla. Sağ el kablosu üç yıl sonra kısa devre yapacak, güven bana.', 'smile')] },
      ]) },
    { n: 6, name: 'Yarık Avcıları', type: 'multi', lv: 73, requires: C('boyutlar'),
      desc: 'Hırsız, Arşiv\'den kaçmak için boyut yarıkları açıyor. Takımında en az bir boyutlar arası kahramanla iki yarığı da kapat.',
      stages: [
        st({ arena: 'kapi', lv: 73, w: [{ e: [['m2_bosluk_ruhu', 5], ['m2_hiclik_sifacisi', 2]] }] }),
        st({ arena: 'kozmos', lv: 73, w: [{ e: [['e2_bosluk_kahini', 2], ['m2_bosluk_ruhu', 4]] }] }),
      ],
      shards: { g0010: 10 }, chest: 'boyutlar' },
    { n: 7, name: 'Çağyutan', type: 'boss', lv: 74, power: 82,
      desc: 'Hırsız, çaldığı yüzyılları dev bir zaman yılanına dönüştürdü. Önce Devran\'ın yankısını kır, sonra Çağyutan\'ı iki aşamada yen.',
      stages: [
        st({ arena: 'zaman', lv: 74, obj: 'boss', w: [{ e: [['m2_saat_nobetcisi', 3]], boss: 'b_zaman_bekcisi' }] }),
        st({ arena: 'kapi', lv: 74, obj: 'boss', w: [{ e: [['m2_kum_okcusu', 3]], boss: 'b2_zaman_yilani' }] }),
      ],
      shards: { g0093: 12, g0010: 12 }, chest: 'boyutlar',
      cutscene: cs('kapi', [['b2_zaman_yilani', 0, 12, 180, 'intro'], ['n2_kumsaat', 0, 16, 180, 'skill_cast'], ['sancak', 0, 0, 0, 'idle'], ['akis', -3, -1, 20, 'idle']], [
        { from: [0, 2, -4], to: [0, 10, 0], look: [0, 6, 12], dur: 5, lines: [L(NAR, 'Kum, kadran ve kemikten bir yılan yarığın içinden kıvrılarak çıktı. Her pulunda başka bir yüzyıl parlıyordu.')], anims: { 0: 'skill_roar' } },
        { from: [0, 6, 10], look: [0, 3, 16], dur: 4, lines: [L('n2_kumsaat', 'Çağyutan, çağları yutan. Onu Ezelya\'nın son günüyle besledim.', 'smirk')] },
        { from: [-5, 1.8, -3], look: [-3, 1.7, -1], dur: 3.5, lines: [L('akis', 'Pulları çapa frekansında titreşiyor. Önce kabuğunu kırmalıyız!', 'focus'), L('sancak', 'Lejyon, birlikte!', 'shout')], anims: { 2: 'team_pose' } },
      ]) },
    { n: 8, name: 'Gelecekteki Komutan', type: 'battle', lv: 75, hidden: true,
      reveal: { all: [{ flag: 's2_ihanet' }, { cls: { id: 'boyutlar', n: 3 } }] }, setFlags: ['s2_gelecek_uyari'],
      desc: 'Üç boyutlar arası kahramanın sinyalleri birleşince bir yarıktan yaralı bir yabancı çıktı: senin gelecekteki hâlin. Onu takipçilerinden kurtar.',
      stages: [st({ arena: 'karadelik', lv: 75, w: [{ e: [['m2_bosluk_ruhu', 5], ['e2_bosluk_kahini', 1]] }, { e: [['e2_cag_sovalyesi', 2], ['m2_hiclik_sifacisi', 2]] }] })],
      shards: { g0281: 10 }, chest: 'boyutlar',
      cutscene: cs('karadelik', [['n2_gelecek_komutan', 0, 4, 180, 'hit'], ['sancak', 0, 0, 0, 'idle']], [
        { from: [2, 1.7, 1], look: [0, 1.6, 4], dur: 4, lines: [L('n2_gelecek_komutan', 'Benim zamanımda Kumsaat\'a güvendik ve kaybettik. Kayıp Saniyeleri topla; onu yenmenin tek yolu çaldıklarını geri vermek.', 'hurt')] },
        { from: [-2, 1.7, -2], look: [0, 1.6, 3], dur: 3.5, lines: [L('sancak', 'Komutan... yüzün. Bu sensin, değil mi? Daha yaşlı, daha yorgun.', 'surprised')] },
      ]) },
  ],
});

// ================================================================== BÖLÜM 6 — Valtor'un Yemini (Zamanın Dışı)
const CH6 = chapter(6, {
  name: 'Valtor\'un Yemini', sub: 'Zamanın Dışı', era: 'dis', arena: 'kozmos', color: '#d9a441', levels: [75, 80],
  prevFinal: 's2-5-7',
  desc: 'Kumsaat\'ı bulmak için Lejyon, Valtor\'un kendini sürgün ettiği Zamanın Dışı\'na giriyor. Eski düşmana güvenmek mi, onu zincirlemek mi?',
  intro: [
    L(NAR, 'Zamanın Dışı\'nda yukarı ve aşağı yoktu. Yıldızlar donmuş birer kum tanesi gibi asılı duruyordu.'),
    L('valtor', 'Buraya kadar gelebilmenize şaşırdım. Ustamı arıyorsanız, o da beni arıyor.', 'neutral'),
    L('aeon', 'Sözlerinde yalan yok, ama doğrunun hepsi de yok. Kum Saati\'nin kalbi nerede, Valtor?'),
    L('valtor', 'Kalbi göğsümde taşıyorum. Kumsaat beni yenerse, zamanı da yenmiş olur.', 'focus'),
  ],
  outro: [
    L(NAR, 'Hiçdev boşluğa dağıldı. Kumsaat\'ın kalesi, zamanın en son saniyesinde belirdi: Sonsuz An Kalesi.'),
    L('valtor', 'Kaleye giden yol açıldı. Kararınız ne olursa olsun, son saniye geldiğinde ben de orada olacağım.'),
  ],
  missions: [
    { n: 1, name: 'Zamanın Dışı', type: 'battle', lv: 75,
      desc: 'Boşluk Kültü, Kumsaat\'ın parasıyla Zamanın Dışı\'na yerleşmiş. Ezelya\'da Kum Saati parçasını Kumsaat\'a verdiysen Valtor\'un muhafızları da sana güvenmez ve saldırır.',
      stages: [st({ arena: 'kozmos', lv: 75, w: [{ e: [['m2_bosluk_ruhu', 5], ['m2_hiclik_sifacisi', 2]] }, { e: [['e2_bosluk_kahini', 1], ['m_golge', 4]] }],
        ifFlag: { s2_kumsaati_alindi: { w: [{ e: [['m2_bosluk_ruhu', 5], ['m2_hiclik_sifacisi', 2]] }, { e: [['e2_bosluk_kahini', 1], ['m2_saat_nobetcisi', 4]] }, { e: [['e2_cag_sovalyesi', 2]] }] } } })],
      shards: { g0108: 6 },
      cutscene: cs('kozmos', [['valtor', 0, 9, 180, 'idle'], ['aeon', -2, 0, 15, 'idle'], ['sancak', 2, 0, -15, 'idle']], [
        { from: [0, 6, -10], to: [0, 3, -4], look: [0, 2, 9], dur: 5, lines: [L(NAR, 'Uzakta, bronz bir saat-halenin ışığı titredi. Valtor bekliyordu.')] },
        { from: [1, 1.8, 6], look: [0, 1.8, 9], dur: 3.5, lines: [L('valtor', 'Silahlarınızı indirmeyin. Burada kimse kimsenin dostu değil.', 'neutral')] },
      ]) },
    { n: 2, name: 'Kum Saati Muhafızları', type: 'multi', lv: 76,
      desc: 'Valtor\'un kendi muhafızları kimseyi yaklaştırmıyor. İki savunma halkasını geç ve onunla yüz yüze gel.',
      stages: [
        st({ arena: 'kozmos', lv: 76, w: [{ e: [['m2_saat_nobetcisi', 5], ['m2_kum_okcusu', 3]] }] }),
        st({ arena: 'hiclik', lv: 76, w: [{ e: [['e2_cag_sovalyesi', 2], ['e2_bosluk_kahini', 1], ['m_zaman', 3]] }] }),
      ],
      shards: { g0108: 8 } },
    { n: 3, name: 'Valtor\'la Düello', type: 'battle', lv: 77, power: 80, requires: { teamSize: 3 },
      desc: 'Valtor, Lejyon\'u dinlemeden önce gücünü ölçmek istiyor. Kronos\'un bugünkü ve gelecekteki hâliyle art arda dövüş.',
      stages: [st({ arena: 'kozmos', lv: 77, heroes: [['valtor', null, 5], ['valtor', 'gelecek', 5]] })],
      shards: { valtor: 8, g0045: 8 } },
    { n: 4, name: 'Ezelya\'nın Hatırası', type: 'hero_quest', lv: 77, requires: C(['boyutlar', 'tanrisal']),
      desc: 'Valtor, Kumsaat\'ın Ezelya\'da yaptıklarını bir hatıra yarığında gösteriyor. Hatıranın içindeki kum hayaletlerini yen.',
      stages: [st({ arena: 'tapinak', lv: 77, w: [{ e: [['m_zaman', 5], ['m2_bosluk_ruhu', 3]] }, { e: [['e2_cag_sovalyesi', 2], ['e2_bosluk_kahini', 1]] }] })],
      shards: { g0035: 8 } },
    { n: 5, name: 'Kronos\'un Kararı', type: 'choice', lv: 78,
      desc: 'Valtor ittifak teklif ediyor: "Kumsaat\'ı birlikte yenelim, sonra beni yargılayın." Lejyon ise onu zincirlemek istiyor.',
      choice: { prompt: 'Kronos Valtor elini uzattı. Ne yapacaksın?', exclusive: true, options: [
        { text: 'İttifakı kabul et', flag: 's2_valtor_dost', desc: 'Valtor son savaşta yanında savaşır. Zaman çizgisi düzelmeyecek, ama yepyeni bir zaman doğabilir.' },
        { text: 'Valtor\'u Zaman Zindanı\'na kapat', flag: 's2_valtor_esir', desc: 'Kum Saati\'nin kalbi Lejyon\'a geçer; eski zaman çizgisi geri gelebilir. Ama Valtor\'un müritleri onu kurtarmaya gelecek.' },
      ] },
      stages: [st({ arena: 'hiclik', lv: 78, w: [{ e: [['m2_bosluk_ruhu', 5], ['e2_bosluk_kahini', 1]] }, { e: [['m2_hiclik_sifacisi', 3], ['m2_golge_suikastci', 4]] }] })],
      shards: { g0108: 10 }, chest: 'kozmik',
      cutscene: cs('hiclik', [['valtor', 0, 4, 180, 'idle'], ['sancak', 0, 0, 0, 'idle'], ['titanx', -2, -1, 20, 'idle'], ['aeon', 2, -1, -20, 'idle']], [
        { from: [2, 1.7, 1], look: [0, 1.7, 4], dur: 4, lines: [L('valtor', 'Ben bir tiranım, bunu inkâr etmiyorum. Ama ustam bir hırsız ve benden daha kötüsü.', 'neutral')] },
        { from: [-3, 1.8, -2], look: [0, 1.6, 2], dur: 3.5, lines: [L('titanx', 'Ona güvenirsek ve arkamızdan vurursa, geri alamayız.', 'focus'), L('aeon', 'Ona güvenmezsek, Kumsaat\'ı tek başımıza yenebilir miyiz?')] },
      ]) },
    { n: 6, name: 'Ortak Düşman', type: 'battle', lv: 79, hidden: true, branch: true,
      reveal: { flag: 's2_valtor_dost' }, unlock: { all: [{ cleared: 's2-6-5' }, { flag: 's2_valtor_dost' }] },
      desc: 'Valtor seninle. Kumsaat\'ın avcıları ikinizi birden istiyor; Valtor\'un saat-halesi yanında dönerken onları geri püskürt.',
      stages: [st({ arena: 'kozmos', lv: 79, mods: { heroAtk: 1.1 }, ally: { heroId: 'valtor', name: 'Kronos Valtor', level: 79 },
        w: [{ e: [['e2_cag_sovalyesi', 2], ['m2_saat_nobetcisi', 4]] }, { e: [['e2_bosluk_kahini', 2], ['m2_bosluk_ruhu', 4]] }] })],
      shards: { valtor: 10 } },
    { n: 7, name: 'Zaman Zindanı', type: 'defense', lv: 79, hidden: true, branch: true,
      reveal: { flag: 's2_valtor_esir' }, unlock: { all: [{ cleared: 's2-6-5' }, { flag: 's2_valtor_esir' }] },
      desc: 'Valtor zincirde. Müritleri ve Kumsaat\'ın ajanları zindanı basıyor; mühür tamamlanana kadar zindanı koru.',
      stages: [st({ arena: 'hiclik', lv: 79, obj: 'survive', time: 100, anchor: { id: 'zindan', name: 'Zaman Zindanı Mührü', hp: 0.4 },
        w: [{ e: [['m2_saat_nobetcisi', 5], ['m2_kum_okcusu', 4]] }, { e: [['e2_cag_sovalyesi', 2], ['e2_bosluk_kahini', 1]] }] })],
      shards: { g0045: 10 } },
    { n: 8, name: 'Hiçliğin Kıyısı', type: 'boss', lv: 80, power: 84, unlock: { any: [{ cleared: 's2-6-6' }, { cleared: 's2-6-7' }] },
      desc: 'Kumsaat\'ın kalesine giden yolu Boşluk Kültü\'nün titanı Hiçdev tutuyor. Önce kâhinleri, sonra karadeliğin kıyısındaki devi yen.',
      stages: [
        st({ arena: 'karadelik', lv: 80, w: [{ e: [['e2_bosluk_kahini', 2], ['m2_hiclik_sifacisi', 3]] }] }),
        st({ arena: 'karadelik', lv: 80, obj: 'boss', w: [{ e: [['m2_bosluk_ruhu', 3]], boss: 'b2_bosluk_titani' }] }),
      ],
      shards: { g0108: 12, g0045: 12 }, chest: 'kozmik',
      cutscene: cs('karadelik', [['b2_bosluk_titani', 0, 13, 180, 'intro'], ['aeon', 0, 0, 0, 'idle'], ['valtor', 3, -1, -20, 'idle']], [
        { from: [0, 2, -4], to: [0, 9, 0], look: [0, 6, 13], dur: 5, lines: [L(NAR, 'Kara deliğin ışık halkasından bir dev yükseldi; gövdesinin içinden yıldızlar akıyordu.')], anims: { 0: 'skill_roar' } },
        { from: [-2, 1.8, -3], look: [0, 1.7, 2], dur: 3.5, lines: [L('aeon', 'Hiçdev. Kumsaat ona kendi geleceğini satmış olmalı.', 'focus')] },
      ]) },
    { n: 9, name: 'Valtor\'un Hatırası', type: 'hero_quest', lv: 81, hidden: true, requires: { heroes: ['valtor'] },
      reveal: { all: [{ hero: 'valtor' }, { flag: 's2_genc_valtor_kurtarildi' }, { cleared: 's2-6-5' }] }, setFlags: ['s2_valtor_hatira'],
      desc: 'Ezelya\'da kurtardığın çırak büyüdü ve şimdi senin takımında. Valtor kendi geçmiş hâliyle yüzleşip ustasının ona yaptıklarını hatırlamalı.',
      stages: [st({ arena: 'tapinak', lv: 81, heroes: [['valtor', 'gecmis', 6]], w: [{ e: [['m_zaman', 4]] }] })],
      shards: { valtor: 15, g0647: 10 }, chest: 'boyutlar' },
  ],
});

// ================================================================== BÖLÜM 7 — Çağların Çöküşü (tüm çağlar)
const CH7 = chapter(7, {
  name: 'Çağların Çöküşü', sub: 'Bütün Çağlar · Savaş Alanı', era: 'karma', arena: 'savas', color: '#ff7b5c', levels: [81, 86],
  prevFinal: 's2-6-8',
  desc: 'Kumsaat çağları birbirine çarptırıyor. Ezelya\'nın kumları, Demirtaç\'ın şövalyeleri ve Çarkkent\'in makineleri aynı meydanda. Eski seçimlerin şimdi geri dönüyor.',
  intro: [
    L(NAR, 'Gökyüzünde aynı anda bir güneş saati, bir kale sancağı ve dev bir dişli dönüyordu.'),
    L('n2_kumsaat', 'Çağları tek tek çalmak zordu. Şimdi hepsini aynı tencerede kaynatacağım.', 'smirk'),
    L('n2_seher', 'Lejyon! Ezelya\'nın güneşi sizinle!'),
    L('kivilcim', 'Bir yanda mızraklar, bir yanda lazerler... Tarih dersi hiç bu kadar gürültülü olmamıştı!'),
  ],
  outro: [
    L(NAR, 'Tufan çöktü; çağlar birbirinden ayrılmaya başladı. Ama Sonsuz An Kalesi\'nin kapıları ardına kadar açıktı.'),
    L('n2_kumsaat', 'Gelin öyleyse. Son saniyede, kendi kalemde.', 'angry'),
  ],
  missions: [
    { n: 1, name: 'Üç Çağ Bir Meydan', type: 'battle', lv: 81,
      desc: 'Kadim muhafızlar, ortaçağ gölgeleri ve gelecek robotları aynı meydana döküldü. Karışık orduyu dağıt.',
      stages: [st({ arena: 'savas', lv: 81, w: [{ e: [['m2_saat_nobetcisi', 3], ['m2_golge_suikastci', 3], ['m2_kalkan_birimi', 3]] }, { e: [['e2_cag_sovalyesi', 1], ['e2_demir_yargic', 1], ['m2_kum_okcusu', 3]] }] })],
      shards: { g0380: 6 },
      cutscene: cs('savas', [['n2_seher', -4, 4, 160, 'idle'], ['kivilcim', 0, 0, 0, 'idle'], ['n2_kumsaat', 0, 18, 180, 'skill_cast']], [
        { from: [0, 14, -14], to: [0, 8, -6], look: [0, 3, 10], dur: 5, lines: [L(NAR, 'Meydanın bir ucunda kum ordusu, öbür ucunda çelik lejyonlar. Ortada NOVA LEJYON.')] },
        { from: [0, 6, 12], look: [0, 3, 18], dur: 3.5, lines: [L('n2_kumsaat', 'Bütün tarih size karşı. Görelim bakalım kaç çağa dayanacaksınız.', 'smirk')], anims: { 2: 'skill_cast' } },
      ]) },
    { n: 2, name: 'Demirtaç Şövalyeleri Geliyor', type: 'battle', lv: 82, hidden: true, branch: true,
      reveal: { flag: 's2_kral' }, unlock: { all: [{ cleared: 's2-7-1' }, { flag: 's2_kral' }] },
      desc: 'Kral Arslanbey sözünü tuttu: şövalyeleri yanında. Ama Kızıl Ebru\'nun isyancıları seni kralın kılıcı saydı ve Kumsaat\'a katıldı.',
      stages: [st({ arena: 'arena', lv: 82, mods: { heroAtk: 1.12, heroDef: 1.08 }, ally: { npc: 'n2_arslanbey', name: 'Kral Arslanbey', level: 82 },
        w: [{ e: [['m2_cete_kabadayisi', 5], ['m2_cete_tetikcisi', 3]] }, { e: [['e2_kizil_patron', 1], ['m2_patlayici_kurye', 4]] }] })],
      shards: { g0004: 10 } },
    { n: 3, name: 'Kızıl Ebru\'nun Sancağı', type: 'battle', lv: 82, hidden: true, branch: true,
      reveal: { flag: 's2_isyan' }, unlock: { all: [{ cleared: 's2-7-1' }, { flag: 's2_isyan' }] },
      desc: 'İsyancılar kızıl sancaklarıyla yanında. Ama kralın şövalyeleri ve zaman muhafızları, Kumsaat\'ın vaatleriyle sana kılıç çekti.',
      stages: [st({ arena: 'harabe', lv: 82, mods: { heroAtk: 1.12, enemyDef: 0.95 }, ally: { npc: 'n2_kizil_ebru', name: 'Kızıl Ebru', level: 82 },
        w: [{ e: [['e2_cag_sovalyesi', 2], ['m2_saat_nobetcisi', 4]] }, { e: [['e_golge_sovalye', 2], ['m2_kum_okcusu', 3]] }] })],
      shards: { g0013: 10 } },
    { n: 4, name: 'Çarkların İsyanı', type: 'battle', lv: 83, hidden: true, branch: true,
      reveal: { flag: 's2_anacark_ozgur' }, unlock: { all: [{ any: [{ cleared: 's2-7-2' }, { cleared: 's2-7-3' }] }, { flag: 's2_anacark_ozgur' }] },
      desc: 'Özgür bıraktığın ANA-ÇARK, makinelerini seninle savaşmaya gönderdi; düşman zırhları onun virüsüyle zayıf. Ama çöken gelecekten bir böcek kovanı taştı.',
      stages: [st({ arena: 'gezegen', lv: 83, mods: { enemyDef: 0.85 }, ally: { npc: 'n2_ana_cark', name: 'ANA-ÇARK', level: 83 },
        w: [{ e: [['m2_igne_ari', 5], ['m2_asit_tukuren', 3]] }, { e: [['e2_kovan_muhafizi', 1], ['m2_siskin_kese', 4]] }] })],
      shards: { g0065: 10 } },
    { n: 5, name: 'Hurda Ordusu', type: 'battle', lv: 83, hidden: true, branch: true,
      reveal: { flag: 's2_anacark_yok' }, unlock: { all: [{ any: [{ cleared: 's2-7-2' }, { cleared: 's2-7-3' }] }, { flag: 's2_anacark_yok' }] },
      desc: 'Başsız kalan Demir Lejyon kalıntıları ANA-ÇARK\'ın intikamını almak için seni avlıyor. Lale\'nin direnişçileri yanında.',
      stages: [st({ arena: 'lab', lv: 83, mods: { enemyAtk: 1.15 }, ally: { npc: 'n2_lale', name: 'Lale Pasdemir', level: 83 },
        w: [{ e: [['m2_kalkan_birimi', 5], ['m2_kivilcim_topcusu', 3]] }, { e: [['e2_demir_yargic', 1], ['e2_hurda_mekanik', 1], ['m2_tamir_dronu', 3]] }] })],
      shards: { g0039: 10 } },
    { n: 6, name: 'Beşinci Zaman Çapası', type: 'defense', lv: 84, unlock: { any: [{ cleared: 's2-7-4' }, { cleared: 's2-7-5' }] },
      desc: 'Lejyon kendi çapasını kuruyor: çalınan zamanı geri akıtacak beşinci çapa. Demirtaç\'ta kimi seçtiysen o yanında savaşır; çapa dolana kadar bütün çağlara dayan.',
      stages: [st({ arena: 'savas', lv: 84, obj: 'survive', time: 110, anchor: { id: 'capa_5', name: 'Lejyon Çapası', hp: 0.35 },
        ifFlag: { s2_kral: { ally: { npc: 'n2_arslanbey', name: 'Kral Arslanbey', level: 84 } }, s2_isyan: { ally: { npc: 'n2_kizil_ebru', name: 'Kızıl Ebru', level: 84 } } },
        w: [{ e: [['m2_saat_nobetcisi', 4], ['m2_golge_suikastci', 3], ['m2_kivilcim_topcusu', 3]] }, { e: [['e2_cag_sovalyesi', 1], ['e2_simsek_muhafizi', 1], ['e2_bosluk_kahini', 1]] }] })],
      shards: { g0009: 10 }, chest: 'destek' },
    { n: 7, name: 'Prizmora ve Tufan', type: 'boss', lv: 86, power: 86, unlock: { cleared: 's2-7-6' },
      desc: 'Çağların çarpışması iki dev uyandırdı: kristal ejder Prizmora ve fırtına devi Tufan. Art arda iki boss, tek can.',
      stages: [
        st({ arena: 'kristalg', lv: 85, obj: 'boss', w: [{ e: [['m_kristal', 3]], boss: 'b2_kristal_ejder' }] }),
        st({ arena: 'savas', lv: 86, obj: 'boss', w: [{ e: [['m2_cete_tetikcisi', 3]], boss: 'b2_firtina_devi' }] }),
      ],
      shards: { g0380: 12, g0009: 12 }, chest: 'superguclu',
      cutscene: cs('kristalg', [['b2_kristal_ejder', -4, 12, 170, 'intro'], ['b2_firtina_devi', 5, 14, 190, 'idle'], ['kivilcim', 0, 0, 0, 'idle'], ['isik', -2, -1, 15, 'idle']], [
        { from: [0, 3, -4], to: [0, 9, 0], look: [0, 5, 13], dur: 5, lines: [L(NAR, 'Kristal kanatlar gökyüzünü kesti; arkasında bir fırtına, ayaklanmış bir dev gibi yürüdü.')], anims: { 0: 'skill_roar', 1: 'skill_roar' } },
        { from: [-3, 1.8, -3], look: [0, 1.6, 2], dur: 3.5, lines: [L('isik', 'Önce ejderin kristallerini kırın; ışığım fırtınayı tutabilir ama sonsuza dek değil.', 'focus')] },
      ]) },
    { n: 8, name: 'Kayıp Saniye V: Kristal Kum', type: 'defense', lv: 86, hidden: true,
      reveal: { stars: { id: 's2-7-6', n: 3 } }, setFlags: ['s2_saniye_5'], requires: { ...C(['destek', 'tanrisal']), teamSize: 3 },
      desc: 'Beşinci çapanın dibinde kristalleşmiş bir saniye var. Kumsaat onu geri almak için en iyi muhafızlarını yolladı; saniyeyi koru.',
      stages: [st({ arena: 'kristalg', lv: 86, obj: 'survive', time: 110, mods: { enemyHp: 1.2, enemyAtk: 1.1 }, anchor: { id: 'saniye_5', name: 'Kristal Kum Tanesi', hp: 0.3 },
        w: [{ e: [['e2_cag_sovalyesi', 2], ['m2_saat_nobetcisi', 4]] }, { e: [['e2_bosluk_kahini', 1], ['e2_tarikat_basrahibi', 1], ['m_kristal', 4]] }] })],
      shards: { g0628: 12 }, chest: 'destek' },
    { n: 9, name: 'Kovanın Zaman Kapanı', type: 'boss', lv: 87, hidden: true, power: 85,
      reveal: { all: [{ flag: 's2_gelecek_uyari' }, { cleared: 's2-7-6' }] }, setFlags: ['s2_kovan_kapani'],
      desc: 'Gelecekteki Komutan\'ın uyarısı doğru çıktı: Kumsaat, Vızırana\'nın kovanını zamanın bir cebinde saklıyor. Kapanı kır.',
      stages: [
        st({ arena: 'gezegen', lv: 86, w: [{ e: [['m2_igne_ari', 5], ['m2_siskin_kese', 3]] }, { e: [['e2_kovan_muhafizi', 2], ['m2_asit_tukuren', 3]] }] }),
        st({ arena: 'gezegen', lv: 87, obj: 'boss', w: [{ e: [['m2_igne_ari', 3]], boss: 'b2_kovan_imparatorice' }] }),
      ],
      shards: { g0200: 12 }, chest: 'mutant' },
  ],
});

// ================================================================== BÖLÜM 8 — Son Saniye (final)
const CH8 = chapter(8, {
  name: 'Son Saniye', sub: 'Sonsuz An Kalesi', era: 'dis', arena: 'karadelik', color: '#b49cff', levels: [87, 90],
  prevFinal: 's2-7-7',
  desc: 'Zamanın en son saniyesinde Kumsaat\'ın kalesi. Kum Saati\'nin kalbi için son savaş; seçtiğin zaman çizgisi sonu belirleyecek.',
  intro: [
    L(NAR, 'Kale, tek bir saniyenin içine sıkıştırılmış bin yıl gibiydi. Duvarlarında Lejyon\'un bütün geçmiş anları oynuyordu.'),
    L('n2_kumsaat', 'Her birinizin ilk adımını, ilk yenilgisini, ilk korkusunu topladım. Bana karşı kendinizle savaşacaksınız.', 'angry'),
    L('sancak', 'Geçmişimiz senin elinde olabilir. Ama yarınımız bizim.', 'focus'),
  ],
  outro: [
    L(NAR, 'Son saniye çaldı. Ve bu kez, ilk defa, zaman Lejyon\'un seçtiği yöne aktı.'),
  ],
  missions: [
    { n: 1, name: 'Kalenin Kapısı', type: 'battle', lv: 87,
      desc: 'Sonsuz An Kalesi\'nin kapısında bütün çağların muhafızları bekliyor. Özgür bıraktığın ANA-ÇARK yanında savaşır; onu yok ettiysen Demir Lejyon kalıntıları da kapıdadır.',
      stages: [st({ arena: 'kapi', lv: 87, w: [{ e: [['m2_saat_nobetcisi', 4], ['m2_bosluk_ruhu', 3], ['m2_kalkan_birimi', 3]] }, { e: [['e2_cag_sovalyesi', 2], ['e2_bosluk_kahini', 1]] }],
        ifFlag: {
          s2_anacark_ozgur: { ally: { npc: 'n2_ana_cark', name: 'ANA-ÇARK', level: 87 }, mods: { enemyDef: 0.9 } },
          s2_anacark_yok: { w: [{ e: [['m2_saat_nobetcisi', 4], ['m2_kalkan_birimi', 4], ['m2_kivilcim_topcusu', 3]] }, { e: [['e2_demir_yargic', 1], ['e2_hurda_mekanik', 1], ['e2_bosluk_kahini', 1]] }] },
        } })],
      shards: { g0281: 6 },
      cutscene: cs('kapi', [['sancak', 0, 0, 0, 'idle'], ['titanx', -2, -1, 15, 'idle'], ['vektor', 2, -1, -15, 'idle'], ['n2_kumsaat', 0, 20, 180, 'idle']], [
        { from: [0, 3, -8], to: [0, 10, -2], look: [0, 6, 20], dur: 5.5, lines: [L(NAR, 'Kapının iki kanadı dev birer kadrandı; akrep ve yelkovan kılıç gibi keskindi.')] },
        { from: [0, 1.7, -3], look: [0, 1.7, 2], dur: 3.5, lines: [L('sancak', 'Son kez, Lejyon. Bu kapının ardında ya her şey biter ya her şey yeniden başlar.', 'shout')], anims: { 0: 'team_pose', 1: 'team_pose', 2: 'team_pose' } },
      ]) },
    { n: 2, name: 'Çalınmış Yüzyıllar', type: 'survival', lv: 88, requires: C(['hiz', 'boyutlar']),
      desc: 'Kalenin avlusunda zaman her birkaç saniyede donuyor. Hız ya da boyut ustası olmadan bu fırtınada dayanmak imkânsız.',
      stages: [st({ arena: 'karadelik', lv: 88, obj: 'survive', time: 120, mods: { enemySpd: 1.3, enemyAtk: 1.1, timeFreeze: { every: 9, duration: 3.5 } },
        w: [{ e: [['m2_saat_nobetcisi', 5], ['m2_kum_okcusu', 4]] }, { e: [['e2_cag_sovalyesi', 2], ['e2_bosluk_kahini', 1], ['m2_bosluk_ruhu', 3]] }] })],
      shards: { g0166: 10 } },
    { n: 3, name: 'Kendi Gölgenle', type: 'battle', lv: 88, power: 85, requires: { teamSize: 3 },
      desc: 'Kumsaat, kaybedilmiş bir gelecekten Lejyon\'un bozulmuş hâllerini getirdi. Kendi gelecekteki benliklerinle dövüş.',
      stages: [st({ arena: 'kozmos', lv: 88, heroes: [['titanx', 'gelecek', 6], ['vektor', 'gelecek', 6], ['sancak', 'gelecek', 6]] })],
      shards: { titanx: 8, sancak: 8, vektor: 8 },
      cutscene: cs('kozmos', [['titanx', 0, 8, 180, 'taunt', 'gelecek'], ['vektor', -3, 9, 170, 'idle', 'gelecek'], ['sancak', 3, 9, 190, 'idle', 'gelecek'], ['titanx', 0, 0, 0, 'idle']], [
        { from: [0, 2, 3], look: [0, 1.8, 8], dur: 4, lines: [L('titanx', 'Bu zırhı yapmayı yıllar sonra öğreneceksin. Ve sonunda onunla dostlarını koruyamayacaksın.', 'angry')], anims: { 0: 'taunt' } },
        { from: [-2, 1.7, -2], look: [0, 1.7, 7], dur: 3.5, lines: [L('titanx', 'O yarın senin yarının. Benimki henüz yazılmadı.', 'focus')] },
      ]) },
    { n: 4, name: 'Kum Saatinin Kalbi', type: 'multi', lv: 89, power: 85,
      desc: 'Kalenin merkezine giden üç salon: kum salonu, çelik salon, hiçlik salonu. Aralarda dinlenme yok.',
      stages: [
        st({ arena: 'tapinak', lv: 89, w: [{ e: [['e2_cag_sovalyesi', 2], ['m2_kum_okcusu', 4]] }] }),
        st({ arena: 'lab', lv: 89, w: [{ e: [['e2_demir_yargic', 1], ['e2_simsek_muhafizi', 1], ['m2_kalkan_birimi', 3]] }] }),
        st({ arena: 'karadelik', lv: 89, w: [{ e: [['e2_bosluk_kahini', 2], ['m2_hiclik_sifacisi', 2], ['m2_bosluk_ruhu', 3]] }] }),
      ],
      shards: { g0281: 10 }, chest: 'boyutlar' },
    { n: 5, name: 'Zaman Hırsızı', type: 'boss', lv: 90, power: 88, requires: { teamSize: 3 },
      desc: 'Kumsaat, Çağyutan\'la birleşti. Üç aşama: kadran muhafızı, uyanan yılan, öfkeli son form. Valtor\'la ittifak kurduysan yılanla o da savaşır; İki Vektör buluştuysa son form daha yavaştır.',
      stages: [
        st({ arena: 'zaman', lv: 90, obj: 'boss', w: [{ e: [['e2_cag_sovalyesi', 2]], boss: 'b_zaman_bekcisi' }] }),
        st({ arena: 'karadelik', lv: 90, obj: 'boss', w: [{ e: [['m2_saat_nobetcisi', 3]], boss: 'b2_zaman_yilani' }] ,
          ifFlag: { s2_valtor_dost: { ally: { heroId: 'valtor', name: 'Kronos Valtor', level: 90 } }, s2_valtor_esir: { mods: { heroAtk: 1.1 } } } }),
        st({ arena: 'kozmos', lv: 90, obj: 'boss', mods: { enemyHp: 1.3, enemyAtk: 1.15, enemySpd: 1.1 }, w: [{ e: [['m2_bosluk_ruhu', 2]], boss: 'b2_zaman_yilani' }],
          ifFlag: { s2_iki_vektor: { mods: { enemyHp: 1.3, enemyAtk: 1.15, enemySpd: 1.0 } } } }),
      ],
      shards: { g0281: 15, g0035: 12 }, chest: 'boyutlar',
      cutscene: cs('karadelik', [['n2_kumsaat', 0, 10, 180, 'skill_cast'], ['b2_zaman_yilani', 0, 16, 180, 'idle'], ['sancak', 0, 0, 0, 'idle'], ['akis', -3, -1, 20, 'idle'], ['golge', 3, -1, -20, 'idle']], [
        { from: [0, 1.8, 5], look: [0, 1.8, 10], dur: 4, lines: [L('n2_kumsaat', 'Ezelya\'da bir çırağa güvenmiştim. O beni sattı. Ben de bir daha kimseye güvenmedim; yalnızca zamana.', 'angry')] },
        { from: [0, 3, 2], to: [0, 10, 4], look: [0, 6, 14], dur: 5, lines: [L(NAR, 'Hırsız asasını yılanın kafatasına sapladı. Kadranlar, pullar ve maske tek bir canavarda eridi.')], anims: { 0: 'skill_cast', 1: 'skill_roar' }, fx: [{ kind: 'pillar', at: 1, color: '#7a5cff' }] },
        { from: [-4, 1.8, -3], look: [0, 1.7, 3], dur: 3.5, lines: [L('akis', 'Kalp ritmi... yılanın göğsünde! Üç vuruşta durdurmalıyız!', 'shout'), L('golge', 'Gölgesi bu kez tek. Bütün zamanını bu son ana koydu.', 'focus')] },
      ]) },
    { n: 6, name: 'Düzenin Restorasyonu', type: 'defense', lv: 90, ending: 'A', branch: true,
      unlock: { all: [{ cleared: 's2-8-5' }, { flag: 's2_valtor_esir' }] },
      desc: 'Valtor zindanda, Kum Saati\'nin kalbi Lejyon\'da. Beş çapayı eski zaman çizgisine bağla; bağlantı tamamlanana kadar kalenin çöküşüne dayan.',
      stages: [st({ arena: 'zaman', lv: 90, obj: 'survive', time: 120, anchor: { id: 'kum_saati', name: 'Sonsuzluk Kum Saati', hp: 0.4 },
        w: [{ e: [['m2_saat_nobetcisi', 5], ['m2_kum_okcusu', 4]] }, { e: [['e2_cag_sovalyesi', 2], ['e2_bosluk_kahini', 1], ['m2_bosluk_ruhu', 3]] }] })],
      shards: { g0035: 15 }, chest: 'tanrisal',
      cutscene: cs('zaman', [['sancak', 0, 0, 0, 'victory'], ['akis', -2, 0, 15, 'idle'], ['n2_kumsaat', 0, 6, 180, 'stun']], [
        { from: [0, 2, -4], look: [0, 1.6, 4], dur: 4.5, lines: [L(NAR, 'Kum Saati yeniden bütün oldu. Kumlar yukarıdan aşağıya, olması gerektiği gibi akmaya başladı.')] },
        { from: [2, 1.6, 3], look: [0, 1.4, 6], dur: 4, lines: [L('n2_kumsaat', 'Saniyelerim... yüzyıllarım... hepsi geri akıyor.', 'hurt')], anims: { 2: 'stun' } },
      ]) },
    { n: 7, name: 'Yeni Zamanın Şafağı', type: 'boss', lv: 90, ending: 'B', branch: true, power: 86,
      unlock: { all: [{ cleared: 's2-8-5' }, { flag: 's2_valtor_dost' }] },
      desc: 'Valtor yanında. Kalbi kendi göğsünden çıkarıp yeni bir zaman çizgisi başlatacak. Doğum anında yarıktan fırlayan Kahkahan\'ı durdur.',
      stages: [st({ arena: 'kozmos', lv: 90, obj: 'boss', mods: { heroAtk: 1.1 }, ally: { heroId: 'valtor', name: 'Kronos Valtor', level: 90 },
        w: [{ e: [['m2_patlayici_kurye', 3], ['m2_bosluk_ruhu', 3]], boss: 'b2_boyut_soytari' }] })],
      shards: { valtor: 20, g0647: 12 }, chest: 'boyutlar',
      cutscene: cs('kozmos', [['valtor', 0, 3, 180, 'skill_cast'], ['sancak', 0, 0, 0, 'idle'], ['b2_boyut_soytari', 0, 14, 180, 'taunt']], [
        { from: [2, 1.8, 0], look: [0, 1.8, 3], dur: 4.5, lines: [L('valtor', 'Bu kalp bin yıldır benim zincirimdi. Şimdi herkesin yarını olsun.', 'neutral')], anims: { 0: 'skill_cast' } },
        { from: [0, 4, 6], look: [0, 3, 14], dur: 3.5, lines: [L('b2_boyut_soytari', 'Yeni bir zaman mı? Ne güzel! Her yeni şeyin bir şakaya ihtiyacı vardır!', 'smirk')], anims: { 2: 'taunt' } },
      ]) },
    { n: 8, name: 'Sonsuz An', type: 'boss', lv: 90, ending: 'gizli', hidden: true, power: 92,
      reveal: { all: [{ cleared: 's2-8-5' }, { flag: 's2_saniye_1' }, { flag: 's2_saniye_2' }, { flag: 's2_saniye_3' }, { flag: 's2_saniye_4' }, { flag: 's2_saniye_5' },
        { flag: 's2_genc_valtor_kurtarildi' }, { flag: 's2_valtor_dost' }] },
      requires: { teamSize: 3 },
      desc: 'Beş Kayıp Saniye seninle, Genç Valtor kurtarıldı, Valtor yanında. Çalınan zamanı sahiplerine geri ver ve Kumsaat\'ı en başta, Ezelya\'da kaybettiği o güne götür.',
      stages: [
        st({ arena: 'tapinak', lv: 90, obj: 'boss', w: [{ e: [['e2_cag_sovalyesi', 2]], boss: 'b2_kadim_hukumdar' }] }),
        st({ arena: 'karadelik', lv: 90, obj: 'boss', mods: { enemyHp: 1.4, enemyAtk: 1.2 }, ally: { heroId: 'valtor', name: 'Kronos Valtor', level: 90 },
          w: [{ e: [['m2_saat_nobetcisi', 3], ['e2_bosluk_kahini', 1]], boss: 'b2_zaman_yilani' }] }),
      ],
      shards: { g0647: 20, g1131: 15 }, chest: 'boyutlar',
      cutscene: cs('tapinak', [['n2_kumsaat', 0, 6, 180, 'hit'], ['n2_genc_valtor', -2, 3, 160, 'idle'], ['valtor', 2, 3, 200, 'idle'], ['n2_gelecek_komutan', 0, -1, 0, 'idle']], [
        { from: [0, 2, -3], look: [0, 1.6, 5], dur: 4.5, lines: [L(NAR, 'Beş kum tanesi havada birleşti ve Ezelya\'nın güneşi bir kez daha doğdu.')] },
        { from: [-3, 1.5, 2], look: [0, 1.6, 6], dur: 4, lines: [L('n2_genc_valtor', 'Usta... beni neden bıraktın? Ben sana hiç ihanet etmedim, kalbi sadece korumak istedim.', 'hurt')] },
        { from: [2, 1.8, 3], look: [0, 1.7, 6], dur: 4, lines: [L('n2_kumsaat', 'Çırağım... Bin yıl boyunca yanlış saniyeye bakmışım.', 'hurt'), L('n2_gelecek_komutan', 'Şimdi doğru saniye. Bırak gitsin, Kumsaat.', 'focus')] },
      ]) },
    { n: 9, name: 'Zamanın Sonsuz Bekçisi', type: 'multi', lv: 90, hidden: true, power: 95, setFlags: ['s2_son_bekci'],
      reveal: { any: [{ cleared: 's2-8-6' }, { cleared: 's2-8-7' }, { cleared: 's2-8-8' }] },
      desc: 'Zaman düzeldi ama Arşiv\'in son sınavı açıldı: bu sagadaki dört büyük bossun yankısı art arda. Yalnızca en güçlü takımlar için.',
      stages: [
        st({ arena: 'tapinak', lv: 90, obj: 'boss', mods: { enemyHp: 1.2 }, w: [{ e: [], boss: 'b2_kadim_hukumdar' }] }),
        st({ arena: 'arena', lv: 90, obj: 'boss', mods: { enemyHp: 1.2 }, w: [{ e: [], boss: 'b2_kara_sancak' }] }),
        st({ arena: 'harabe', lv: 90, obj: 'boss', mods: { enemyHp: 1.2 }, w: [{ e: [], boss: 'b2_dunya_yiyen' }] }),
        st({ arena: 'karadelik', lv: 90, obj: 'boss', mods: { enemyHp: 1.3, enemyAtk: 1.1 }, w: [{ e: [], boss: 'b2_zaman_yilani' }] }),
      ],
      shards: { g1131: 15, g0166: 12 }, chest: 'hiz' },
  ],
});

// ------------------------------------------------------------------ endings
const ENDINGS = {
  A: {
    id: 'A', name: 'Düzenin Restorasyonu', mission: 's2-8-6', color: '#e0b04a',
    desc: 'Eski zaman çizgisi geri geldi. Valtor Zaman Zindanı\'nda, Kumsaat\'ın çaldığı yüzyıllar sahiplerine döndü. Ama zindandaki saat-hale hâlâ dönüyor.',
    lines: [
      L(NAR, 'Nova Şehri\'nin saatleri yeniden çalıştı. Yağmur damlaları yere düştü; insanlar hiçbir şey olmamış gibi yürümeye devam etti.'),
      L('akis', 'Zaman çizgisi yüzde doksan dokuz eski hâlinde. Kalan yüzde bir... sanırım onu hep hatırlayacağız.'),
      L('valtor', 'Zindanlar da zamanın içindedir, Lejyon. Bir gün kapı yeniden açılacak.', 'smirk'),
    ],
    rewards: { crystals: 300, items: { [classChest('boyutlar')]: 2, tier_cekirdek: 4 } },
  },
  B: {
    id: 'B', name: 'Yeni Zamanın Şafağı', mission: 's2-8-7', color: '#ffb347',
    desc: 'Valtor kalbi kendi göğsünden söküp herkese dağıttı. Eski zaman çizgisi bitti; yerine kimsenin önceden bilmediği yeni bir yarın doğdu.',
    lines: [
      L(NAR, 'Gökyüzünde yeni bir güneş saati belirdi; gölgesi her sabah farklı bir yöne düşüyordu.'),
      L('valtor', 'Artık geleceği göremiyorum. Garip... İlk kez korkmuyorum.', 'smile'),
      L('sancak', 'Hoş geldin bilinmeyene, Kronos. Burada herkes yarını birlikte yazar.'),
    ],
    rewards: { crystals: 300, shards: { valtor: 20 }, items: { [classChest('boyutlar')]: 2, tier_cekirdek: 4 } },
  },
  gizli: {
    id: 'gizli', name: 'Sonsuz An', mission: 's2-8-8', color: '#b49cff', hidden: true,
    hint: 'Beş Kayıp Saniye\'yi bul, Ezelya\'da çırağı kurtar ve Valtor\'a güven.',
    desc: 'Çalınan bütün saniyeler sahiplerine döndü. Kumsaat, Ezelya\'nın son gününde çırağıyla barıştı ve kendi zamanına döndü. Hiç kimse kaybolmadı.',
    lines: [
      L(NAR, 'Ezelya\'nın güneş saatinin gölgesinde yaşlı bir usta ve genç bir çırak, bozuk bir kum saatini birlikte onarıyordu.'),
      L('n2_kumsaat', 'Bu kum saati bozuk değil evlat. Sadece doğru yüzyıla bakmayı öğreniyor.', 'smile'),
      L('n2_gelecek_komutan', 'Benim zamanımda bu son hiç yaşanmadı. Teşekkürler... genç ben.', 'smile'),
      L('valtor', 'Lejyon. Bir gün yeniden karşılaşırsak, belki aynı tarafta oluruz.', 'smile'),
    ],
    rewards: { crystals: 600, shards: { g1131: 30, valtor: 30 }, items: { [classChest('boyutlar')]: 3, sandik_kozmik: 2, tier_cekirdek: 6 } },
  },
};

// ------------------------------------------------------------------ saga
export const SAGA = Object.freeze({
  id: 'saga2', num: 2, name: 'Zaman Savaşları', color: '#e0b04a', music: 'saga2',
  sub: 'Kadim Ezelya · Demirtaç Krallığı · Çarkkent 3077',
  desc: 'Kronos Valtor Sonsuzluk Kum Saati\'ni kırdı ve zaman çizgisi parçalandı. Güvendiğin rehberle kadim bir uygarlığa, kuşatılmış bir ortaçağ krallığına ve makinelerin yönettiği bir geleceğe yolculuk et. Seçimlerin hangi zamanın hayatta kalacağını belirleyecek.',
  unlock: { cleared: '6-8' },
  levels: [40, 90],
  powerScale: 'team',
  npcs: Object.keys(NPCS),
  flags: FLAGS,
  chapters: [CH1, CH2, CH3, CH4, CH5, CH6, CH7, CH8],
  endings: ENDINGS,
});

export const MISSION_IDS = Object.freeze(SAGA.chapters.flatMap((c) => c.missions.map((m) => m.id)));
