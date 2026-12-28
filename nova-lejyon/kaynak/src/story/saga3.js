// NOVA LEJYON v2 — Saga 3 "Boyut Yarığı" (owner: saga3). Pure data + tiny builders, no imports, Node-safe.
// Schema: CONTRACT_V2.md §9 (Saga/Chapter/Mission/StageCfg/Cond/Line/CutsceneDef).
//
// Plot: after the Time Wars, mirror-bright rifts tear open across the sky. The sentient rift "Eşik" leads the Lejyon through
// alternate universes: the Mirror Universe (evil versions of the team, led by Kara Sancak), a universe where the villains won,
// a toy universe of wind-up heroes, and a frozen universe. A refugee "Öteki Sancak" joins them — he is really Kara Sancak,
// acting for Kraliçe Hiç, who feeds on collapsing universes. Choices: trust/suspect Öteki Sancak (ch2), save the Frozen or the
// Toy universe (ch5, ending A/B), forgive or seal Kara Sancak (ch6). Hidden missions + forgiveness open the hidden ending.
//
// Data notes for other modules:
//  - enemy entries carry `alt` (a v1 enemy id) as a fallback if a v2 id is unavailable; bosses also get `alt`.
//  - enemyHeroes entries: {heroId, level, stars, costume:'alt_evren'|'animasyonlu'} (costume is a hint; battle may ignore it).
//  - rewards.first may contain `unlockHero:'g####'` (alternate-universe ally joins the player) — engine/progression handle it.
//  - Line.who may be a hero id, an enemy id, 'anlatici' or a key of NPCS below (NPCS gives name/portrait fallback).

// ---------------------------------------------------------------- NPCs (story-only characters of this saga)
// portrait/model fallback: `hero` (+ `costume`) or `enemy` id to borrow the look from; `glyph` for a pure-text portrait.
export const NPCS = {
  n3_esik: {
    id: 'n3_esik', name: 'Eşik', title: 'Yarıkların Bilinci', color: '#7af0ff', glyph: '◈',
    desc: 'Evrenler arasındaki çatlakların kendisi. Binlerce dünyanın yankısıyla konuşan, kırılgan ama meraklı bir bilinç.',
    voice: { pitch: 1.35, rate: 0.9 },
  },
  n3_oteki_sancak: {
    id: 'n3_oteki_sancak', name: 'Öteki Sancak', title: 'Ayna Evrenin Kaçağı', color: '#b9a6ff', hero: 'sancak', costume: 'alt_evren',
    becomes: 'b2_kara_sancak',
    desc: 'Ayna Evren\'den kaçtığını söyleyen, Sancak\'ın yorgun ve yaralı bir yansıması. Sesi fazla tanıdık, gözleri fazla karanlık.',
    voice: { pitch: 0.85, rate: 0.95 },
  },
  n3_ayna_volkar: {
    id: 'n3_ayna_volkar', name: 'Ayna Volkar', title: 'Kara Fırtına', color: '#8f6bff', hero: 'volkar', costume: 'alt_evren',
    desc: 'Yıldırımını öfkeyle besleyen Volkar yansıması. Takımını kaybettiği gün gökyüzüne savaş açmış.',
    voice: { pitch: 0.75, rate: 1.0 },
  },
  n3_ayna_titanx: {
    id: 'n3_ayna_titanx', name: 'Ayna Titan-X', title: 'Demir Vicdan', color: '#ff7a3c', hero: 'titanx', costume: 'alt_evren',
    desc: 'Zırhını vicdanının yerine koymuş bir dahi. Her savaşı bir hesap tablosu gibi görür.',
    voice: { pitch: 0.9, rate: 1.1 },
  },
  n3_ayna_sirius: {
    id: 'n3_ayna_sirius', name: 'Ayna Sirius', title: 'Sessiz Yörünge', color: '#3cf0d0', hero: 'sirius', costume: 'alt_evren',
    desc: 'Telekinezisiyle şehirleri havada asılı tutan, kimseye güvenmeyen Sirius yansıması.',
    voice: { pitch: 1.1, rate: 0.9 },
  },
  n3_son_isik: {
    id: 'n3_son_isik', name: 'Son Işık', title: 'Direnişin Lideri', color: '#fff2b0', hero: 'isik', costume: 'alt_evren',
    desc: 'Kötülerin kazandığı evrende hayatta kalan son kahraman. Yılların savaşı yüzünü sertleştirmiş ama ışığını söndürememiş.',
    voice: { pitch: 1.05, rate: 0.92 },
  },
  n3_kurmaca: {
    id: 'n3_kurmaca', name: 'Usta Kurmaca', title: 'Oyuncak Evrenin Yapımcısı', color: '#ffcf3c', hero: 'rokko', costume: 'animasyonlu',
    desc: 'Oyuncak Evren\'i dişli ve yayla kuran tamirci. Yarattıklarını sever ama kimsenin anahtarı kendinden başkasında durmasın ister.',
    voice: { pitch: 1.25, rate: 1.15 },
  },
  n3_ayaz: {
    id: 'n3_ayaz', name: 'Ayaz Buzkıran', title: 'Donmuş Evrenin Bekçisi', color: '#bfe8ff', hero: 'buzkiran', costume: 'alt_evren',
    desc: 'Evrenini çöküşten korumak için onu zamanın içinde donduran Buzkıran. Yüzyıllardır tek başına nöbet tutuyor.',
    voice: { pitch: 0.95, rate: 0.85 },
  },
  n3_hic_yansima: {
    id: 'n3_hic_yansima', name: 'Yansıma Kraliçe', title: 'Hiç\'in Aynadaki Yüzü', color: '#6b2bd9', hero: 'kraliceh', costume: 'alt_evren',
    desc: 'Kraliçe Hiç\'in her evrende bıraktığı yansıma. Gizli sonun anahtarı onun hikâyesinde saklı.',
    voice: { pitch: 0.8, rate: 0.88 },
  },
};

// ---------------------------------------------------------------- tiny builders
// v1 fallback for every v2 enemy id (battle/engine may swap to `alt` when the v2 def is missing)
const ALT = {
  m2_bosluk_ruhu: 'm_golge', m2_hiclik_sifacisi: 'm_golge', m2_golge_suikastci: 'm_golge', m2_kara_kuzgun: 'm_golge', m2_golge_rahibi: 'm_golge',
  m2_kalkan_birimi: 'm_robot', m2_tamir_dronu: 'm_drone', m2_kivilcim_topcusu: 'm_nisanci', m2_igne_ari: 'm_bocek', m2_asit_tukuren: 'm_bocek',
  m2_siskin_kese: 'm_bocek', m2_saat_nobetcisi: 'm_zaman', m2_kum_okcusu: 'm_zaman', m2_cete_kabadayisi: 'm_nisanci', m2_cete_tetikcisi: 'm_nisanci',
  m2_patlayici_kurye: 'm_robot',
  e2_demir_yargic: 'e_komutan', e2_simsek_muhafizi: 'e_dev_robot', e2_tarikat_basrahibi: 'e_buyucu', e2_kovan_muhafizi: 'e_golge_sovalye',
  e2_cag_sovalyesi: 'e_golge_sovalye', e2_bosluk_kahini: 'e_buyucu', e2_kizil_patron: 'e_komutan', e2_hurda_mekanik: 'e_dev_robot',
  b2_zaman_yilani: 'b_zaman_bekcisi', b2_dunya_yiyen: 'b_robot_imparator', b2_kara_sancak: 'b_golge_lordu', b2_bosluk_titani: 'b_hiclik_yildizi',
  b2_kovan_imparatorice: 'b_bocek_kralice', b2_firtina_devi: 'b_lav_titan', b2_kristal_ejder: 'b_kristal_dev', b2_boyut_soytari: 'b_mekanik_ejder',
  b2_dusmus_savasci: 'b_golge_lordu', b2_kadim_hukumdar: 'b_robot_imparator',
};
const withAlt = (id) => (ALT[id] ? { id, alt: ALT[id] } : { id });
/** enemy group in a wave */
const e = (id, count = 1, o) => ({ ...withAlt(id), count, ...(o || {}) });
/** elite-flagged group */
const el = (id, count = 1) => e(id, count, { elite: true });
/** wave of enemies */
const w = (...enemies) => ({ enemies });
/** boss wave: boss level = stage level + lvAdd (default 2) */
const wb = (bossId, lvAdd, ...enemies) => ({ enemies, boss: { ...withAlt(bossId), lvAdd: lvAdd ?? 2 } });
/** enemy hero team (alternate-universe versions of roster heroes) */
const MAX_LV = 110;
const eh = (ids, lv, stars = 5, costume = 'alt_evren') => ids.map(heroId => ({ heroId, level: Math.min(MAX_LV, lv), stars, costume }));

/** StageCfg. o: {objective, timeLimit, modifiers, enemyHeroes} */
function S(arena, lv0, waves, o = {}) {
  const lv = Math.min(MAX_LV, lv0);
  const st = { arena, enemyLevel: lv, waves: (waves || []).map(wv => {
    const out = { enemies: (wv.enemies || []).map(x => ({ ...x })) };
    if (wv.boss) { const { lvAdd, ...b } = wv.boss; out.boss = { ...b, level: Math.min(MAX_LV, lv + (lvAdd || 0)) }; }
    return out;
  }) };
  st.objective = o.objective || (waves?.some(x => x.boss) ? 'boss' : 'kill');
  if (o.timeLimit) st.timeLimit = o.timeLimit;
  if (o.modifiers) st.modifiers = { ...o.modifiers };
  if (o.enemyHeroes) st.enemyHeroes = o.enemyHeroes;
  return st;
}

const L = (who, text, expr, side) => ({ who, text, ...(expr ? { expr } : {}), ...(side ? { side } : {}) });

/** cutscene: actors [id, x, z, facingRad, anim, costume?], shots built with SH */
function CS(arena, actors, shots) {
  return {
    arena,
    actors: actors.map(([id, x, z, facing = 0, anim = 'idle', costume]) => ({ id, pos: [x, z], facing, anim, ...(costume ? { costume } : {}) })),
    shots,
  };
}
/** shot: camera dollies 15% toward the look point over dur seconds */
function SH(from, look, dur, lines, anims) {
  const to = from.map((v, i) => Math.round((v + (look[i] - v) * 0.15) * 100) / 100);
  return { cam: { from, to, look, dur }, lines, ...(anims ? { anims } : {}) };
}

const CH_BASE = [0, 60, 66, 73, 80, 87, 94, 100, 106];   // chapter base enemy level (ramps 60 → 110)
const LV = (c, n) => Math.min(MAX_LV, Math.round(CH_BASE[c] + (n - 1) * 0.5));
const cleared = (id) => ({ cleared: id });
const flag = (f) => ({ flag: f });

function rewardsFor(c, type, extra) {
  const big = type === 'boss' ? 1.7 : type === 'multi' || type === 'choice' ? 1.3 : 1;
  const first = {
    gold: Math.round((3000 + c * 700) * big / 50) * 50,
    crystals: Math.round((30 + c * 8) * (type === 'boss' ? 2 : 1)),
    xp: Math.round((600 + c * 150) * big),
    items: { bio_cip: 6 + c, ...(type === 'boss' ? { beceri_kitabi: 2 + Math.floor(c / 2) } : {}), ...(type === 'boss' && c >= 3 ? { tier_cekirdek: 1 + Math.floor(c / 4) } : {}) },
  };
  const repeat = { gold: Math.round(first.gold * 0.35 / 10) * 10, xp: Math.round(first.xp * 0.5), items: { bio_cip: 2 + Math.floor(c / 3) } };
  if (extra) {
    for (const k of Object.keys(extra)) {
      if (k === 'repeat') { Object.assign(repeat, extra.repeat); continue; }
      if (k === 'items') first.items = { ...first.items, ...extra.items };
      else first[k] = extra[k];
    }
  }
  return { first, repeat };
}

function stars3For(stage, type) {
  if (stage.objective === 'survive') return ['Süre dolana kadar hayatta kal', 'Takımın canı %20\'nin üzerinde kalsın', 'Takımın canı %50\'nin üzerindeyken süreyi bitir'];
  const t = stage.timeLimit ? Math.round(stage.timeLimit * 0.5) : 90;
  return [type === 'boss' ? 'Bossu yen' : 'Görevi tamamla', 'Takımın canı %20\'nin üzerinde kalsın', `${t} sn içinde, can %50'nin üzerindeyken bitir`];
}

/** Mission builder. o.stages: (lv) => [StageCfg] */
function M(c, n, o) {
  const lv = o.lv ?? LV(c, n);
  const type = o.type || 'battle';
  const stages = o.stages(lv);
  const m = {
    id: `s3-${c}-${n}`, name: o.name, desc: o.desc, type, stages,
    unlock: o.unlock,
    energy: o.energy ?? (10 + Math.ceil(c / 2) + (type === 'boss' ? 4 : stages.length > 1 ? 2 : 0)),
    recPower: o.recPower ?? Math.round((lv * 300 - 2000) * (type === 'boss' ? 1.08 : 1) / 100) * 100,
    rewards: rewardsFor(c, type, o.rewards),
    stars3: o.stars3 || stars3For(stages[stages.length - 1], type),
  };
  for (const k of ['hidden', 'reveal', 'requires', 'cutscene', 'choice', 'setFlags', 'ending', 'side', 'tags']) if (o[k] !== undefined) m[k] = o[k];
  return m;
}

// common modifier sets
const MIRROR = { enemyHp: 1.35, enemyAtk: 1.15 };           // mirror heroes know your moves
const TOY = { enemySpd: 1.25, enemyHp: 0.85 };             // light, fast wind-up toys
const FROZEN = { enemyDef: 1.25, enemySpd: 0.9 };          // ice-armoured, slow
const COSMIC = { enemyHp: 1.2, enemyAtk: 1.1, enemyDef: 1.1 };

export const SAGA_UNLOCK = { any: [cleared('s2-4-8'), cleared('s2-4-9')] };

// ================================================================= CHAPTER 1 — Çatlak
const ch1 = {
  id: 's3-1', name: 'Bölüm 1: Çatlak', arena: 'kapi',
  intro: [
    L('anlatici', 'Zaman Savaşları sona erdi. Şehir nefes aldı, saatler yeniden doğru işlemeye başladı.'),
    L('anlatici', 'Sonra bir gece gökyüzü ayna gibi çatladı. Her çatlağın içinden başka bir dünya bakıyordu.'),
    L('sancak', 'Lejyon, toplanın. Bu bir fırtına değil; bu bir kapı.', 'focus', 'L'),
  ],
  outro: [
    L('n3_esik', 'Kapılarımı kıran ben değilim, kahramanlar. Biri beni dışarıdan zorluyor.', 'surprised', 'R'),
    L('nebra', 'O zaman çatlakların öbür yanına geçip o eli bulacağız.', 'focus', 'L'),
  ],
  missions: [
    M(1, 1, {
      name: 'Gökteki Çatlak', type: 'battle', unlock: SAGA_UNLOCK,
      desc: 'Şehrin üstünde açılan ilk yarıktan boşluk ruhları dökülüyor. Sokakları temizle.',
      cutscene: CS('sehir', [['sancak', -2, 0, 0.3], ['nebra', 2, 0, -0.3], ['vektor', 0, -2, 0]], [
        SH([0, 3, 9], [0, 4, 0], 4, [
          L('vektor', 'Gökyüzü... çatlıyor mu? Bu normal değil, değil mi?', 'surprised', 'L'),
          L('nebra', 'Rünlerim titriyor. Arkasında başka bir evren var.', 'focus', 'R'),
        ], { 1: 'skill_cast' }),
        SH([4, 2, 5], [0, 1.5, 0], 3, [L('sancak', 'Önce halkı koruyacağız. Sorular sonra.', 'angry', 'L')], { 0: 'intro' }),
      ]),
      stages: lv => [S('sehir', lv, [w(e('m2_bosluk_ruhu', 4), e('m_golge', 3)), w(e('m2_bosluk_ruhu', 5), e('m2_kara_kuzgun', 2))])],
      rewards: { shards: { nebra: 3 } },
    }),
    M(1, 2, {
      name: 'Yankılanan Adımlar', unlock: cleared('s3-1-1'),
      desc: 'Yarığın ağzında, senin hareketlerini taklit eden gölgeler var. Boyut kapısına ulaş.',
      stages: lv => [S('kapi', lv, [w(e('m2_golge_suikastci', 3), e('m2_kara_kuzgun', 3)), w(e('m2_golge_suikastci', 4), el('m2_golge_rahibi', 1))])],
    }),
    M(1, 3, {
      name: 'Eşik Konuşuyor', type: 'multi', unlock: cleared('s3-1-2'),
      desc: 'Kapı bir ses çıkarıyor: yarıkların kendisi seninle konuşmak istiyor. İki dalga saldırı boyunca onu koru.',
      cutscene: CS('kapi', [['sancak', -1.5, 2, 3.1], ['nebra', 1.5, 2, 3.1]], [
        SH([0, 2.5, 8], [0, 3, -2], 4, [
          L('n3_esik', 'Sonunda... duyabilen biri. Ben Eşik\'im. Dünyalar arasındaki eşik.', 'neutral', 'R'),
          L('sancak', 'Çatlaklar senin işin mi?', 'focus', 'L'),
          L('n3_esik', 'Hayır. Ben yarayım, bıçak değil. Önce beni dinlemek isteyenleri durdurun.', 'hurt', 'R'),
        ]),
      ]),
      stages: lv => [
        S('kapi', lv, [w(e('m2_bosluk_ruhu', 5), e('m2_hiclik_sifacisi', 2))]),
        S('kapi', lv + 1, [w(e('m2_bosluk_ruhu', 4), el('e2_bosluk_kahini', 1)), w(e('m2_golge_suikastci', 5))]),
      ],
    }),
    M(1, 4, {
      name: 'Kapının Bekçisi', type: 'battle', unlock: cleared('s3-1-3'),
      desc: 'Eşik\'in bekçisi, kendi evreni yutulmuş bir boyut gezgini. Onu kuşatan kültistleri dağıt; sana katılacak.',
      cutscene: CS('kapi', [['sancak', -2, 1, 0.8], ['g0093', 2, -1, -2.3]], [
        SH([0, 2, 7], [0, 1.6, 0], 4, [
          L('g0093', 'Benim evrenim bir aynanın içine çekildi. Geriye sadece ben ve bu kapı kaldı.', 'hurt', 'R'),
          L('sancak', 'Artık yalnız değilsin. Kalkanımız sana da yeter.', 'smile', 'L'),
        ]),
      ]),
      stages: lv => [S('kapi', lv, [w(e('m2_golge_rahibi', 3), e('m2_bosluk_ruhu', 4)), w(el('e2_tarikat_basrahibi', 1), e('m2_kara_kuzgun', 4))])],
      rewards: { unlockHero: 'g0093', crystals: 80 },
      tags: ['ittifak'],
    }),
    M(1, 5, {
      name: 'Yarık Fırtınası', type: 'survival', unlock: cleared('s3-1-4'),
      desc: 'Kapı kararsızlaşıyor. Eşik kendini onarırken 75 saniye boyunca gelen her şeye dayan.',
      stages: lv => [S('kapi', lv, [w(e('m2_bosluk_ruhu', 5), e('m2_golge_suikastci', 3))], { objective: 'survive', timeLimit: 75 })],
    }),
    M(1, 6, {
      name: 'Nebra\'nın Rünleri', type: 'hero_quest', unlock: cleared('s3-1-3'), side: true,
      requires: { heroes: ['nebra'] },
      desc: 'Nebra yarığın şeklini rünlerle haritalayabilir. Ona eşlik et; ritüel sırasında saldırılar olacak. (Nebra takımda olmalı)',
      stages: lv => [S('tapinak', lv, [w(e('m2_bosluk_ruhu', 6), el('e2_bosluk_kahini', 1)), w(e('m2_hiclik_sifacisi', 3), e('m2_golge_rahibi', 3))])],
      rewards: { shards: { nebra: 8 }, items: { kristal_toz: 10 } },
    }),
    M(1, 7, {
      name: 'Ayna Gölgeleri', unlock: cleared('s3-1-5'),
      desc: 'Yarığın öbür yanından yıkık bir şehir görünüyor. Oradan gelen gölgeler senin yüzünü taşıyor.',
      stages: lv => [S('harabe', lv, [w(e('m2_kara_kuzgun', 4), e('m2_golge_suikastci', 3)), w(el('e2_bosluk_kahini', 1), el('e_golge_sovalye', 1), e('m2_bosluk_ruhu', 3))])],
    }),
    M(1, 8, {
      name: 'Ayna Volkar', type: 'boss', unlock: cleared('s3-1-7'),
      desc: 'Yarıktan bir fırtına çıkıyor: Volkar\'ın karanlık yansıması. Önce muhafızlarını, sonra onu yen.',
      cutscene: CS('kapi', [['volkar', 0, -4, 0, 'intro', 'alt_evren'], ['sancak', -1.5, 3, 3.1], ['nebra', 1.5, 3, 3.1]], [
        SH([0, 1.2, 6], [0, 2.2, -4], 4, [
          L('n3_ayna_volkar', 'Sancak... seni bir daha görmek. Bizim evrende sen ilk düşendin.', 'smirk', 'R'),
          L('sancak', 'Ben senin Sancak\'ın değilim.', 'angry', 'L'),
          L('n3_ayna_volkar', 'Henüz değil.', 'shout', 'R'),
        ], { 0: 'taunt' }),
      ]),
      stages: lv => [
        S('kapi', lv, [w(e('m2_golge_suikastci', 5), el('m2_kara_kuzgun', 2))]),
        S('kapi', lv + 2, [], { enemyHeroes: eh(['volkar'], lv + 3, 5), modifiers: { enemyHp: 1.8, enemyAtk: 1.1 } }),
      ],
      setFlags: ['s3_ayna_goruldu'],
      rewards: { shards: { vektor99: 5 } },
    }),
    M(1, 9, {
      name: 'Kayıp Yankı', type: 'battle', hidden: true, unlock: cleared('s3-1-5'), reveal: { stars: { id: 's3-1-5', n: 3 } },
      desc: 'Yarık fırtınasını kusursuz atlattığında, Eşik sana kaybolmuş bir yankının yerini fısıldar.',
      stages: lv => [S('hiclik', lv + 2, [w(e('m2_bosluk_ruhu', 6)), w(el('e2_bosluk_kahini', 2), e('m2_hiclik_sifacisi', 2))], { modifiers: { enemyAtk: 1.2 } })],
      rewards: { crystals: 120, items: { sandik_kozmik: 1 } },
    }),
  ],
};

// ================================================================= CHAPTER 2 — Ayna Evren
const ch2 = {
  id: 's3-2', name: 'Bölüm 2: Ayna Evren', arena: 'harabe',
  intro: [
    L('anlatici', 'Yarığın öbür yanında şehir tanıdık, ama ters. Tabelalar aynadan okunuyor, gökyüzü kara bir menekşe.'),
    L('g0093', 'Burası Ayna Evren. Kahramanların kaybettiği, kaybettikçe sertleştiği yer.', 'focus', 'R'),
    L('vektor', 'Yani... burada kötü bir Vektör de mi var? Lütfen daha yakışıklı olmasın.', 'smirk', 'L'),
  ],
  outro: [
    L('n3_oteki_sancak', 'Ayna Lejyonu dağıldı ama efendileri değil. Onu bir sonraki evrende bulacaksınız.', 'focus', 'R'),
    L('sancak', 'Bizimle gel. Bir sancak daha her zaman işe yarar.', 'smile', 'L'),
  ],
  missions: [
    M(2, 1, {
      name: 'Ters Gökyüzü', unlock: cleared('s3-1-8'),
      desc: 'Ayna Evren\'in yıkık sokaklarına adım at. Devriyeler yansımaları korumak için ateş açıyor.',
      stages: lv => [S('harabe', lv, [w(e('m2_cete_tetikcisi', 4), e('m2_kara_kuzgun', 3)), w(e('m2_cete_kabadayisi', 4), el('e2_kizil_patron', 1))])],
    }),
    M(2, 2, {
      name: 'Ayna Titan-X', unlock: cleared('s3-2-1'),
      desc: 'Fabrika bölgesini Titan-X\'in yansıması yönetiyor. Dronlarını düşür, ardından onu durdur.',
      stages: lv => [
        S('harabe', lv, [w(e('m2_tamir_dronu', 3), e('m_drone', 4)), w(e('m2_kivilcim_topcusu', 4), e('m2_kalkan_birimi', 2))]),
        S('ussu', lv + 1, [], { enemyHeroes: eh(['titanx'], lv + 2, 5), modifiers: MIRROR }),
      ],
      type: 'multi',
      rewards: { shards: { titanx: 5 } },
    }),
    M(2, 3, {
      name: 'Öteki Sancak', unlock: cleared('s3-2-2'),
      desc: 'Gölge rahipleri bir esiri yarığa sürüklüyor. Esirin yüzü... Sancak\'ın yüzü.',
      cutscene: CS('harabe', [['sancak', -2, 2, 2.4], ['sancak', 2, -2, -0.8, 'hit', 'alt_evren']], [
        SH([0, 1.8, 6], [0, 1.6, 0], 5, [
          L('n3_oteki_sancak', 'Durun! Ben onlardan değilim. Ayna Lejyonu\'ndan kaçtım.', 'hurt', 'R'),
          L('sancak', 'Yüzüme bakmak tuhaf. Ama gözlerin yorgun, yalan söylemiyor gibi.', 'focus', 'L'),
          L('n3_oteki_sancak', 'Lideri... Kara Sancak\'ı tanıyorum. Size yolu gösterebilirim.', 'neutral', 'R'),
        ]),
      ]),
      stages: lv => [S('harabe', lv, [w(e('m2_golge_rahibi', 4), e('m2_golge_suikastci', 3)), w(el('e2_tarikat_basrahibi', 1), e('m2_kara_kuzgun', 4))])],
    }),
    M(2, 4, {
      name: 'Güven mi, Şüphe mi?', type: 'choice', unlock: cleared('s3-2-3'),
      desc: 'Öteki Sancak takıma katılmak istiyor. Kararını ver, sonra peşinizdeki avcılarla yüzleş.',
      choice: {
        prompt: 'Öteki Sancak yolunu bildiğini söylüyor. Ona güvenecek misin?',
        options: [
          { text: 'Ona güven', flag: 's3_sancak_guven', desc: 'Kapılarını açarsın. Yol kısalır, ama sırtın açıkta kalır.' },
          { text: 'Şüpheyle yaklaş', flag: 's3_sancak_suphe', desc: 'Yanında kalmasına izin verirsin ama her adımını izlersin.' },
        ],
      },
      stages: lv => [S('sehir', lv, [w(e('m2_golge_suikastci', 5), e('m2_cete_tetikcisi', 3)), w(el('e_golge_sovalye', 2), e('m2_kara_kuzgun', 3))])],
    }),
    M(2, 5, {
      name: 'Ayna Sirius', unlock: cleared('s3-2-4'),
      desc: 'Havada asılı duran bir kule. Sirius\'un yansıması kimseyi içeri almıyor; zorla gir.',
      cutscene: CS('sehir', [['sirius', 0, -3, 0, 'intro', 'alt_evren'], ['sancak', -1.5, 3, 3.1], ['sancak', 1.5, 3, 3.1, 'idle', 'alt_evren']], [
        SH([0, 3.5, 7], [0, 2.5, -3], 4, [
          L('n3_ayna_sirius', 'Bu evrende güven, ilk kırılan şeydi. Sizin de kırılacak.', 'neutral', 'R'),
          L('n3_oteki_sancak', 'Onu dinlemeyin. Sesi yörüngesi kadar soğuk.', 'focus', 'L'),
        ]),
      ]),
      stages: lv => [
        S('harabe', lv, [w(e('m2_bosluk_ruhu', 4), e('m2_kivilcim_topcusu', 3))]),
        S('kule', lv + 1, [], { enemyHeroes: eh(['sirius'], lv + 2, 5), modifiers: MIRROR }),
      ],
      type: 'multi',
      rewards: { shards: { sirius: 5 } },
    }),
    M(2, 6, {
      name: 'Fırtına Fırtınaya Karşı', type: 'hero_quest', unlock: cleared('s3-2-5'), side: true,
      requires: { heroes: ['volkar'] },
      desc: 'Ayna Volkar geri döndü ve yalnızca gerçek Volkar\'la dövüşmek istiyor. (Volkar takımda olmalı)',
      stages: lv => [S('harabe', lv + 2, [w(e('m2_kivilcim_topcusu', 4))], { enemyHeroes: eh(['volkar'], lv + 3, 6), modifiers: { enemyHp: 2.2, enemyAtk: 1.2 } })],
      rewards: { shards: { volkar: 10 }, crystals: 90 },
    }),
    M(2, 7, {
      name: 'Gölge Geçidi', unlock: cleared('s3-2-5'),
      desc: 'Ayna Evren\'in direnişçisi, gölgelerin arasından geçit açabiliyor. Onu tuzaktan kurtar; ittifak teklif ediyor.',
      cutscene: CS('harabe', [['g0273', 0, -1, 0, 'intro'], ['sancak', -1.8, 2, 2.6], ['vektor', 1.8, 2, -2.6]], [
        SH([2, 1.7, 5], [0, 1.6, -1], 4, [
          L('g0273', 'Herkes yansımalarından korkar. Ben kendi yansımamı yendim; geçitlerim sizin.', 'smirk', 'R'),
          L('vektor', 'Tamam, bu bayağı havalı bir giriş oldu.', 'smile', 'L'),
        ]),
      ]),
      stages: lv => [S('harabe', lv, [w(e('m2_golge_suikastci', 5), el('m2_golge_rahibi', 2)), w(el('e2_tarikat_basrahibi', 1), el('e_golge_sovalye', 1), e('m2_kara_kuzgun', 3))])],
      rewards: { unlockHero: 'g0273', crystals: 90 },
      tags: ['ittifak'],
    }),
    M(2, 8, {
      name: 'Ayna Lejyonu', type: 'boss', unlock: cleared('s3-2-7'),
      desc: 'Üç aşamalı hesaplaşma: Ayna Lejyonu\'nun kalesi, Volkar ve Titan-X yansımaları, ve onların infazcısı Kırıkkanat.',
      cutscene: CS('harabe', [['volkar', -2, -4, 0, 'taunt', 'alt_evren'], ['titanx', 2, -4, 0, 'idle', 'alt_evren'], ['sancak', 0, 3, 3.1]], [
        SH([0, 1.5, 8], [0, 2, -4], 4, [
          L('n3_ayna_titanx', 'Hesapladım: kazanma ihtimaliniz yüzde on iki.', 'neutral', 'R'),
          L('sancak', 'Hesabına cesareti eklemeyi unuttun.', 'smirk', 'L'),
        ]),
        SH([6, 3, 0], [0, 2, -4], 3, [L('n3_ayna_volkar', 'Kırıkkanat! Kapıları kapat. Kimse çıkmayacak.', 'shout', 'R')], { 0: 'skill_roar' }),
      ]),
      stages: lv => [
        S('harabe', lv, [w(e('m2_golge_suikastci', 5), e('m2_cete_tetikcisi', 3)), w(el('e2_kizil_patron', 1), el('e2_tarikat_basrahibi', 1))]),
        S('sehir', lv + 1, [], { enemyHeroes: eh(['volkar', 'titanx'], lv + 2, 5), modifiers: MIRROR }),
        S('kapi', lv + 2, [wb('b2_dusmus_savasci', 2, e('m2_kara_kuzgun', 3))]),
      ],
      setFlags: ['s3_ayna_lejyonu_dagildi'],
      rewards: { shards: { vektor99: 8, samuray: 4 } },
    }),
    M(2, 9, {
      name: 'Kırılan Ayna', type: 'survival', unlock: cleared('s3-2-8'), side: true,
      desc: 'Ayna Evren\'in kapısı çöküyor. Son mültecileri geçirene kadar 90 saniye dayan.',
      stages: lv => [S('kapi', lv, [w(e('m2_golge_suikastci', 4), e('m2_bosluk_ruhu', 4))], { objective: 'survive', timeLimit: 90, modifiers: { enemySpd: 1.15 } })],
      rewards: { items: { kristal_toz: 15, sandik_kahraman: 1 } },
    }),
    M(2, 10, {
      name: 'Sancakların Yemini', type: 'hero_quest', hidden: true, unlock: cleared('s3-2-8'),
      reveal: { heroStars: { id: 'sancak', n: 5 } },
      requires: { heroes: ['sancak'] },
      desc: 'Sancak\'ın yıldızı parladıkça Ayna Evren\'in eski yemin taşı uyanıyor. Gerçek Sancak orada sınanacak.',
      stages: lv => [S('tapinak', lv + 3, [w(el('e_golge_sovalye', 2), e('m2_golge_rahibi', 4))], { enemyHeroes: eh(['sancak'], lv + 3, 6), modifiers: { enemyHp: 1.8, enemyAtk: 1.15 } })],
      rewards: { shards: { sancak: 15 }, crystals: 150 },
      setFlags: ['s3_yemin_tasi'],
    }),
  ],
};

// ================================================================= CHAPTER 3 — Kazanan Kötüler
const ch3 = {
  id: 's3-3', name: 'Bölüm 3: Kötülerin Kazandığı Dünya', arena: 'savas',
  intro: [
    L('anlatici', 'Bir sonraki yarık, Karanlık Konsey\'in bayraklarıyla dolu bir gökyüzüne açılıyor. Bu evrende kahramanlar kaybetmiş.'),
    L('n3_oteki_sancak', 'Burada Konsey kazandı. Kraliçe Hiç bile bu dünyaya diz çöktürmekten sıkılmış.', 'focus', 'R'),
    L('nebra', 'Kraliçe Hiç... Bu ismi neden bu kadar rahat söylüyorsun?', 'focus', 'L'),
  ],
  outro: [
    L('n3_son_isik', 'Yıllardır ilk kez meydanda bir bayrak yere düştü. Teşekkür ederim, yabancı kahramanlar.', 'smile', 'R'),
    L('n3_esik', 'Bir dünya kurtuldu, ama başka dünyalar çatırdıyor. Sesleri... oyuncak çıngırağı gibi.', 'surprised', 'R'),
  ],
  missions: [
    M(3, 1, {
      name: 'Konsey Bayrakları', unlock: cleared('s3-2-8'),
      desc: 'Konsey\'in demir lejyonu meydanı tutuyor. İlk bayrağı indir.',
      stages: lv => [S('savas', lv, [w(e('m_robot', 4), e('m2_kalkan_birimi', 3)), w(e('m2_kivilcim_topcusu', 4), el('e2_simsek_muhafizi', 1))])],
    }),
    M(3, 2, {
      name: 'Direnişin Sesi', type: 'defense', unlock: cleared('s3-3-1'),
      desc: 'Son Işık\'ın gizli yayın kulesi yayını bitirene kadar 80 saniye savun.',
      cutscene: CS('ussu', [['isik', 0, -2, 0, 'idle', 'alt_evren'], ['sancak', -1.6, 2, 2.8], ['nebra', 1.6, 2, -2.8]], [
        SH([0, 2, 6], [0, 1.6, -2], 5, [
          L('n3_son_isik', 'Sizi tanıyorum. Bu evrenin Sancak\'ı benim kollarımda öldü.', 'hurt', 'R'),
          L('sancak', 'O zaman onun bitiremediğini birlikte bitirelim.', 'focus', 'L'),
          L('n3_son_isik', 'Yayın kulesi bütün şehre umut gönderecek. Ama önce ayakta kalması lazım.', 'neutral', 'R'),
        ]),
      ]),
      stages: lv => [S('ussu', lv, [w(e('m_robot', 4), e('m2_kivilcim_topcusu', 3))], { objective: 'survive', timeLimit: 80 })],
    }),
    M(3, 3, {
      name: 'Demir Yargıç', unlock: cleared('s3-3-2'),
      desc: 'Konsey\'in yargıçları direnişçileri tek tek mahkûm ediyor. Mahkemeyi dağıt.',
      stages: lv => [S('savas', lv, [w(e('m2_kalkan_birimi', 4), e('m2_tamir_dronu', 2)), w(el('e2_demir_yargic', 2), e('m_robot', 3))])],
    }),
    M(3, 4, {
      name: 'Şifacının İzi', unlock: cleared('s3-3-3'),
      desc: 'Zamanı geri saran bir şifacı yaralı direnişçileri ayakta tutuyor. Avcılar onu sıkıştırdı; yetiş.',
      cutscene: CS('harabe', [['g0009', 0, -1, 0, 'skill_cast'], ['sancak', -1.5, 2.5, 2.8]], [
        SH([1.5, 1.6, 4.5], [0, 1.5, -1], 4, [
          L('g0009', 'Her yarayı birkaç saniye geri sarabilirim. Ama bu evrenin yarası yıllardır açık.', 'hurt', 'R'),
          L('sancak', 'Bizimle gel. Başka dünyalarda da sarılacak yaralar var.', 'smile', 'L'),
        ]),
      ]),
      stages: lv => [S('harabe', lv, [w(e('m2_cete_tetikcisi', 4), e('m2_patlayici_kurye', 3)), w(el('e2_hurda_mekanik', 1), el('e2_kizil_patron', 1), e('m2_cete_kabadayisi', 3))])],
      rewards: { unlockHero: 'g0009', crystals: 100 },
      tags: ['ittifak'],
    }),
    M(3, 5, {
      name: 'Esir Kampı', type: 'multi', unlock: cleared('s3-3-4'),
      desc: 'Kahramanların yansımaları bir kampta tutuluyor. Dış çiti, sonra kontrol odasını düşür.',
      stages: lv => [
        S('ussu', lv, [w(e('m_robot', 5), e('m2_kalkan_birimi', 2)), w(e('m2_tamir_dronu', 3), el('e_komutan', 1))]),
        S('lab', lv + 1, [w(e('m2_kivilcim_topcusu', 4), el('e2_simsek_muhafizi', 1), el('e2_demir_yargic', 1))]),
      ],
      rewards: { shards: { kivilcim: 6, rokko: 6 } },
    }),
    M(3, 6, {
      name: 'Destek Hattı', type: 'hero_quest', unlock: cleared('s3-3-4'), side: true,
      requires: { cls: ['destek'], teamSize: 3 },
      desc: 'Kurtarılan esirler sedyelerde. Bir destek kahramanı olmadan ikmal hattı dağılır. (Takımda en az bir Destek sınıfı kahraman olmalı)',
      stages: lv => [S('savas', lv, [w(e('m2_patlayici_kurye', 4), e('m2_cete_tetikcisi', 4))], { objective: 'survive', timeLimit: 70, modifiers: { enemyAtk: 1.2 } })],
      rewards: { items: { enerji_icecegi: 3, beceri_kitabi: 3 } },
    }),
    M(3, 7, {
      name: 'Öğütgeç\'in Fabrikası', type: 'boss', unlock: cleared('s3-3-5'),
      desc: 'Konsey\'in silah fabrikası bütün bir kıtayı yutuyor. Fabrikanın kalbi canlı bir makine: Öğütgeç.',
      stages: lv => [
        S('lab', lv, [w(e('m2_kalkan_birimi', 4), e('m2_tamir_dronu', 3))]),
        S('ussu', lv + 1, [wb('b2_dunya_yiyen', 2, e('m_drone', 3))]),
      ],
      rewards: { shards: { titanx: 6 } },
    }),
    M(3, 8, {
      name: 'Kadim Hükümdar', type: 'boss', unlock: cleared('s3-3-7'),
      desc: 'Bu evrenin Konsey üyeleri ve tahtındaki Kadim Hükümdar. Üç aşamalı taht savaşı.',
      cutscene: CS('savas', [['b2_kadim_hukumdar', 0, -6, 0, 'intro'], ['zerath', -3, -3, 0.3], ['valtor', 3, -3, -0.3], ['sancak', 0, 4, 3.1], ['isik', 1.5, 4, 3.1, 'idle', 'alt_evren']], [
        SH([0, 1.2, 9], [0, 3, -6], 5, [
          L('b2_kadim_hukumdar', 'Bir evren daha mı? Ne güzel. Tahtıma yeni bir halı.', 'smirk', 'R'),
          L('n3_son_isik', 'Bugün o tahttan ineceksin.', 'angry', 'L'),
        ], { 0: 'taunt' }),
        SH([-5, 2, 2], [0, 2, -3], 3, [L('n3_oteki_sancak', '...Hükümdar, sana selam getirdim. Kraliçe\'den.', 'smirk', 'R')]),
        SH([0, 2, 6], [0, 2, 0], 3, [L('nebra', 'Ne dedin sen?', 'surprised', 'L'), L('n3_oteki_sancak', 'Bir savaş taktiği. Onu sarsmak için.', 'neutral', 'R')]),
      ]),
      stages: lv => [
        S('savas', lv, [w(e('m2_kalkan_birimi', 4), el('e2_demir_yargic', 1)), w(el('e2_simsek_muhafizi', 2), e('m_robot', 3))]),
        S('savas', lv + 1, [], { enemyHeroes: eh(['zerath', 'valtor'], lv + 2, 5), modifiers: { enemyHp: 1.3 } }),
        S('kozmos', lv + 2, [wb('b2_kadim_hukumdar', 2, el('e_komutan', 2))]),
      ],
      setFlags: ['s3_hukumdar_dustu', 's3_supheli_selam'],
      rewards: { shards: { zerath: 5, valtor: 5 } },
    }),
    M(3, 9, {
      name: 'Fırtınanın Gölgesi', type: 'battle', hidden: true, unlock: cleared('s3-3-7'),
      reveal: { cls: { id: 'tanrisal', n: 2 } },
      desc: 'İki Tanrısal kahraman toplandığında bu evrenin göklerinde kilitli bir şimşek savaşçısının sesi duyulur.',
      stages: lv => [S('tapinak', lv + 2, [w(el('e2_simsek_muhafizi', 2), e('m2_kivilcim_topcusu', 4)), w(el('e2_demir_yargic', 2))], { modifiers: { enemyAtk: 1.25 } })],
      rewards: { unlockHero: 'g0126', crystals: 150 },
      tags: ['ittifak'],
    }),
  ],
};

// ================================================================= CHAPTER 4 — Oyuncak Evren
const ch4 = {
  id: 's3-4', name: 'Bölüm 4: Oyuncak Evren', arena: 'lab',
  intro: [
    L('anlatici', 'Bu yarığın ardında her şey dişli, yay ve parlak boyadan. Gökyüzünde kocaman bir kurma anahtarı dönüyor.'),
    L('vektor', 'Tamam, bu evrene bayıldım. Bakın, minicik bir ben var!', 'smile', 'L'),
    L('n3_esik', 'Gülümsemeyin. Bu evrenin bütün kalpleri tek bir anahtara bağlı.', 'focus', 'R'),
  ],
  outro: [
    L('n3_kurmaca', 'Kahkahan benim en sevdiğim oyuncağımdı. Onu ben kurdum... ve ben bozdum.', 'hurt', 'R'),
    L('n3_esik', 'Kapılarım daralıyor. Yakında bir evreni kurtarmak, diğerini bırakmak anlamına gelecek.', 'hurt', 'R'),
  ],
  missions: [
    M(4, 1, {
      name: 'Kurmalı Askerler', unlock: cleared('s3-3-8'),
      desc: 'Teneke askerler tıkır tıkır yürüyor ve patlayan kuryeler fırlatıyor. Atölyeye giden yolu aç.',
      stages: lv => [S('lab', lv, [w(e('m_robot', 5), e('m2_patlayici_kurye', 3)), w(e('m2_kalkan_birimi', 3), e('m_drone', 4))], { modifiers: TOY })],
    }),
    M(4, 2, {
      name: 'Usta Kurmaca', unlock: cleared('s3-4-1'),
      desc: 'Oyuncakların yapımcısı atölyesinde mahsur. Onu kurtar, belki bu evrenin anahtarını anlatır.',
      cutscene: CS('lab', [['rokko', 0, -2, 0, 'idle', 'animasyonlu'], ['vektor', -1.5, 2, 2.6], ['sancak', 1.5, 2, -2.6]], [
        SH([0, 1.3, 5], [0, 1.2, -2], 5, [
          L('n3_kurmaca', 'Ah! Gerçek kahramanlar! Etten ve kemikten! Ne kadar... kurulmamış görünüyorsunuz.', 'surprised', 'R'),
          L('n3_kurmaca', 'Kahkahan, gösteri sihirbazım, anahtarı çaldı. Artık her oyuncak onun şarkısıyla dans ediyor.', 'hurt', 'R'),
          L('vektor', 'Kötü bir palyaço ve büyülü bir anahtar. Kesinlikle iyi bitecek.', 'smirk', 'L'),
        ]),
      ]),
      stages: lv => [S('lab', lv, [w(e('m2_cete_kabadayisi', 4), e('m2_patlayici_kurye', 4)), w(el('e2_hurda_mekanik', 1), e('m_drone', 4))], { modifiers: TOY })],
    }),
    M(4, 3, {
      name: 'Oyuncak Lejyon', unlock: cleared('s3-4-2'),
      desc: 'Kurmalı kopyalar: oyuncak Vektör, oyuncak Kıvılcım ve oyuncak Rokko. Küçükler ama çok hızlılar.',
      stages: lv => [S('arena', lv + 1, [], { enemyHeroes: eh(['vektor', 'kivilcim', 'rokko'], lv + 1, 4, 'animasyonlu'), modifiers: { ...TOY, enemyHp: 1.1 } })],
      rewards: { shards: { vektor: 6, kivilcim: 6 } },
    }),
    M(4, 4, {
      name: 'Teknisyenin Kıvılcımı', unlock: cleared('s3-4-3'),
      desc: 'Oyuncakları geri kurabilen bir teknisyen Kahkahan\'ın kafesinde. Kafesi kır; seninle gelmeye hazır.',
      cutscene: CS('lab', [['g0158', 0, -1.5, 0, 'skill_cast'], ['rokko', 2, 0, -1.5, 'idle', 'animasyonlu']], [
        SH([-1.5, 1.6, 4.5], [0, 1.4, -1.5], 4, [
          L('g0158', 'Bütün bu evren tek bir devreye bağlı. Ben devreleri severim, siz de kötü palyaçoları kırmayı. İyi bir ekip olur.', 'smile', 'R'),
        ]),
      ]),
      stages: lv => [S('kule', lv, [w(e('m2_tamir_dronu', 4), e('m2_kivilcim_topcusu', 3)), w(el('e2_hurda_mekanik', 2), e('m2_patlayici_kurye', 3))], { modifiers: TOY })],
      rewards: { unlockHero: 'g0158', crystals: 110 },
      tags: ['ittifak'],
    }),
    M(4, 5, {
      name: 'Kurgu Labirenti', type: 'multi', unlock: cleared('s3-4-4'),
      desc: 'Kahkahan\'ın sahnesine giden yol dönen raflardan bir labirent. Üç kat, üç savaş.',
      stages: lv => [
        S('kule', lv, [w(e('m_robot', 5), e('m2_patlayici_kurye', 2))], { modifiers: TOY }),
        S('lab', lv + 1, [w(e('m2_cete_tetikcisi', 4), e('m2_kivilcim_topcusu', 3))], { modifiers: TOY }),
        S('arena', lv + 2, [w(el('e2_kizil_patron', 1), el('e2_hurda_mekanik', 1), e('m2_cete_kabadayisi', 3))], { modifiers: TOY }),
      ],
    }),
    M(4, 6, {
      name: 'Mühendis Kafası', type: 'hero_quest', unlock: cleared('s3-4-4'), side: true,
      requires: { cls: ['teknolojik'] },
      desc: 'Bozuk bir oyuncak dev şehri eziyor. Onu ancak bir Teknolojik kahraman durdurabilir. (Takımda en az bir Teknolojik sınıfı kahraman olmalı)',
      stages: lv => [S('arena', lv + 1, [w(el('e_dev_robot', 2), e('m2_tamir_dronu', 4)), w(el('e2_hurda_mekanik', 2))], { modifiers: { ...TOY, enemyHp: 1.2 } })],
      rewards: { shards: { rokko: 10, titanx: 4 }, items: { sandik_ekipman: 1 } },
    }),
    M(4, 7, {
      name: 'Konfeti Kıyameti', type: 'survival', unlock: cleared('s3-4-5'), side: true,
      desc: 'Kahkahan şehre konfeti bombaları yağdırıyor. 90 saniye boyunca dayan ve halkı sığınaklara taşı.',
      stages: lv => [S('arena', lv, [w(e('m2_patlayici_kurye', 5), e('m2_cete_tetikcisi', 3))], { objective: 'survive', timeLimit: 90, modifiers: TOY })],
      rewards: { items: { altin_kesesi: 2, kristal_toz: 15 } },
    }),
    M(4, 8, {
      name: 'Kahkahan\'ın Gösterisi', type: 'boss', unlock: cleared('s3-4-5'),
      desc: 'Perde açılıyor. Kahkahan sahnede, anahtar boynunda. Gösteriyi bozan ilk seyirci sen olacaksın.',
      cutscene: CS('arena', [['b2_boyut_soytari', 0, -6, 0, 'intro'], ['vektor', -1.5, 3, 3.1], ['g0158', 1.5, 3, 3.1]], [
        SH([0, 1.2, 8], [0, 3, -6], 5, [
          L('b2_boyut_soytari', 'Hanımlar, beyler, boyutlar! Bu akşamki numaramız: kahramanları kurmak!', 'smile', 'R'),
          L('vektor', 'Bu akşamki numaramız: palyaçoyu kurmamak.', 'smirk', 'L'),
          L('b2_boyut_soytari', 'Bir hanımefendi bana söz verdi: bu evreni kendime saklayabilirim. Hiç denen biri...', 'smirk', 'R'),
        ], { 0: 'taunt' }),
      ]),
      stages: lv => [
        S('arena', lv, [w(e('m2_cete_kabadayisi', 4), e('m2_patlayici_kurye', 4)), w(el('e2_kizil_patron', 2))], { modifiers: TOY }),
        S('arena', lv + 1, [wb('b2_boyut_soytari', 2, e('m2_patlayici_kurye', 3))], { modifiers: { enemySpd: 1.15 } }),
      ],
      setFlags: ['s3_anahtar_kurtarildi'],
      rewards: { shards: { kaosbaz: 6 } },
    }),
    M(4, 9, {
      name: 'Kaosun Oyunu', type: 'hero_quest', hidden: true, unlock: cleared('s3-4-3'),
      reveal: { hero: 'kaosbaz' }, requires: { heroes: ['kaosbaz'] },
      desc: 'Kaosbaz ekibindeyse oyuncakların arasında onun minik bir kopyası belirir: zar atmak için meydan okuyor.',
      stages: lv => [S('arena', lv + 2, [w(e('m2_patlayici_kurye', 6))], { enemyHeroes: eh(['kaosbaz'], lv + 2, 5, 'animasyonlu'), modifiers: { enemySpd: 1.35, enemyAtk: 1.2 } })],
      rewards: { shards: { kaosbaz: 15 }, crystals: 140 },
    }),
  ],
};

// ================================================================= CHAPTER 5 — Donmuş Evren
const ch5 = {
  id: 's3-5', name: 'Bölüm 5: Donmuş Evren', arena: 'buzul',
  intro: [
    L('anlatici', 'Rüzgâr yok. Kar taneleri havada asılı duruyor. Bu evrende zamanın kendisi buz tutmuş.'),
    L('buzkiran', 'Bu buz... benim buzum. Ama ben bunu yapamam. Bu kadarını değil.', 'surprised', 'L'),
    L('n3_oteki_sancak', 'Burası sessiz bir mezar. Kraliçe bu evrenleri hep böyle sever.', 'neutral', 'R'),
  ],
  outro: [
    L('n3_esik', 'Seçtin. Bir kapı açık kalacak, diğeri sonsuza dek kapanacak.', 'hurt', 'R'),
    L('n3_oteki_sancak', 'İyi seçim. Artık... beni takip etmenin zamanı geldi.', 'smirk', 'R'),
  ],
  missions: [
    M(5, 1, {
      name: 'Sonsuz Kış', unlock: cleared('s3-4-8'),
      desc: 'Zamanla birlikte donmuş nöbetçiler çözülmeye başladı. Buzulda yol aç.',
      stages: lv => [S('buzul', lv, [w(e('m_kristal', 4), e('m2_saat_nobetcisi', 3)), w(e('m2_kum_okcusu', 4), el('e2_cag_sovalyesi', 1))], { modifiers: FROZEN })],
    }),
    M(5, 2, {
      name: 'Buzdaki Yüzler', unlock: cleared('s3-5-1'),
      desc: 'Buzun içinde binlerce donmuş yüz var. Ortalarında tek bir canlı: bu evrenin Buzkıran\'ı.',
      cutscene: CS('buzul', [['buzkiran', 0, -2, 0, 'idle', 'alt_evren'], ['buzkiran', -1.5, 2.5, 2.8], ['sancak', 1.5, 2.5, -2.8]], [
        SH([0, 1.6, 6], [0, 1.5, -2], 6, [
          L('n3_ayaz', 'Evrenim çöküyordu. Ben de onu dondurdum. Yüz yıl, bin yıl... saymayı bıraktım.', 'hurt', 'R'),
          L('buzkiran', 'Sen... ben misin? Ne kadar yalnız kalmışsın.', 'hurt', 'L'),
          L('n3_ayaz', 'Buz çatlıyor. Biri onu içeriden kırıyor. Yardım edin, ya da kaçın.', 'focus', 'R'),
        ]),
      ]),
      stages: lv => [S('buzul', lv, [w(e('m2_saat_nobetcisi', 4), e('m_kristal', 3)), w(el('e2_cag_sovalyesi', 2))], { modifiers: FROZEN })],
    }),
    M(5, 3, {
      name: 'Kristal Kovan', unlock: cleared('s3-5-2'),
      desc: 'Kristal böcekler buzu kemirerek donmuş insanlara ulaşıyor. Kovanı dağıt.',
      stages: lv => [S('kristalg', lv, [w(e('m2_igne_ari', 4), e('m2_asit_tukuren', 3)), w(el('e2_kovan_muhafizi', 2), e('m2_siskin_kese', 3))], { modifiers: FROZEN })],
    }),
    M(5, 4, {
      name: 'Buzun Savaşçısı', unlock: cleared('s3-5-3'),
      desc: 'Buzun içinden bir savaşçı uyandı; kılıcı hâlâ donuk ama kararlı. Onunla omuz omuza savaş, sonra yanına al.',
      cutscene: CS('buzul', [['g0074', 0, -1, 0, 'intro'], ['buzkiran', -2, 1.5, 2.4, 'idle', 'alt_evren']], [
        SH([1.5, 1.6, 4.5], [0, 1.6, -1], 4, [
          L('g0074', 'Bin yıllık uykudan sonra ilk gördüğüm şey kahramanlar. Kötü bir uyanış değil.', 'smile', 'R'),
          L('n3_ayaz', 'Onu yanınıza alın. Bu evrende onu bekleyen kimse kalmadı.', 'neutral', 'L'),
        ]),
      ]),
      stages: lv => [S('buzul', lv, [w(e('m_kristal', 5), e('m2_kum_okcusu', 3)), w(el('e2_cag_sovalyesi', 1), el('e_golge_sovalye', 1), e('m2_saat_nobetcisi', 3))], { modifiers: FROZEN })],
      rewards: { unlockHero: 'g0074', crystals: 120 },
      tags: ['ittifak'],
    }),
    M(5, 5, {
      name: 'Ateşin Sırrı', type: 'hero_quest', unlock: cleared('s3-5-4'), side: true,
      requires: { heroes: ['magma'] },
      desc: 'Donmuş kalpleri ancak volkanik ateş eritebilir. Magma Kız, Ayaz\'ın en sevdiği şehri çözecek. (Magma Kız takımda olmalı)',
      stages: lv => [S('buzul', lv + 1, [w(e('m_kristal', 6), el('e2_cag_sovalyesi', 1)), w(e('m2_saat_nobetcisi', 5))], { modifiers: { enemyDef: 1.4 } })],
      rewards: { shards: { magma: 10, buzkiran: 10 } },
    }),
    M(5, 6, {
      name: 'Çözülme', type: 'defense', unlock: cleared('s3-5-4'),
      desc: 'Ayaz buzu kontrollü eritiyor. Şehir uyanana kadar 100 saniye boyunca ona saldıranları durdur.',
      stages: lv => [S('buzul', lv, [w(e('m2_igne_ari', 4), e('m2_saat_nobetcisi', 3))], { objective: 'survive', timeLimit: 100, modifiers: FROZEN })],
    }),
    M(5, 7, {
      name: 'Prizmora', type: 'boss', unlock: cleared('s3-5-6'),
      desc: 'Buzu içeriden kıran şey bir ejder: ışığı kırıp silaha çeviren Prizmora. Kristal gezegende iki aşamalı savaş.',
      cutscene: CS('kristalg', [['b2_kristal_ejder', 0, -7, 0, 'intro'], ['sancak', -1.5, 3, 3.1], ['buzkiran', 1.5, 3, 3.1, 'idle', 'alt_evren']], [
        SH([0, 1, 9], [0, 4, -7], 5, [
          L('b2_kristal_ejder', 'Donmuş bir evren, kırılmayı bekleyen bir mücevherdir. Kraliçem mücevherleri sever.', 'smirk', 'R'),
          L('n3_ayaz', 'Bin yıl bekledim. Bir ejder daha beklemek için çok uzun değil.', 'angry', 'L'),
        ], { 0: 'skill_roar' }),
      ]),
      stages: lv => [
        S('kristalg', lv, [w(e('m2_igne_ari', 4), e('m_kristal', 4)), w(el('e2_kovan_muhafizi', 2))], { modifiers: FROZEN }),
        S('kristalg', lv + 1, [wb('b2_kristal_ejder', 2, e('m_kristal', 3))]),
      ],
      setFlags: ['s3_prizmora_yenildi'],
      rewards: { shards: { buzkiran: 8, kokbek: 6 } },
    }),
    M(5, 8, {
      name: 'İki Evren, Tek Kapı', type: 'choice', unlock: cleared('s3-5-7'),
      desc: 'Yarıklar çöküyor. Eşik yalnızca bir evrene giden kapıyı açık tutabilir. Seç, sonra kapıyı kapatmak isteyen sürüye karşı dayan.',
      cutscene: CS('kapi', [['sancak', -1.5, 2, 3.1], ['nebra', 1.5, 2, 3.1], ['sancak', 0, -2, 0, 'idle', 'alt_evren']], [
        SH([0, 2.5, 7], [0, 3, -2], 5, [
          L('n3_esik', 'Donmuş Evren de, Oyuncak Evren de bana tutunuyor. İkisini birden taşıyamam.', 'hurt', 'R'),
          L('nebra', 'Diğerine ne olacak?', 'hurt', 'L'),
          L('n3_esik', 'Kendi zamanına kapanacak. Belki yaşar, belki unutulur. Bilemem.', 'neutral', 'R'),
          L('n3_oteki_sancak', 'Seçim senin, Sancak. Bir liderin yükü bu.', 'smirk', 'R'),
        ]),
      ]),
      choice: {
        prompt: 'Eşik\'in kapısını hangi evrene açık tutacaksın?',
        options: [
          { text: 'Donmuş Evren\'i kurtar', flag: 's3_kurtar_buz', desc: 'Ayaz\'ın bin yıllık nöbeti biter, buz çözülür. Buz savaşçıları finalde yanında olur. (Son A)' },
          { text: 'Oyuncak Evren\'i kurtar', flag: 's3_kurtar_oyuncak', desc: 'Usta Kurmaca\'nın dünyası yeniden kurulur. Kurmalı ordu finalde yanında olur. (Son B)' },
        ],
      },
      stages: lv => [
        S('kapi', lv, [w(e('m2_bosluk_ruhu', 5), e('m2_hiclik_sifacisi', 2)), w(el('e2_bosluk_kahini', 2))]),
        S('kapi', lv + 1, [w(e('m2_golge_suikastci', 5), el('e_golge_sovalye', 2))], { objective: 'survive', timeLimit: 60 }),
      ],
    }),
    M(5, 9, {
      name: 'Bin Yılın Mezarı', type: 'battle', hidden: true, unlock: cleared('s3-5-7'),
      reveal: { item: { id: 'kristal_toz', n: 150 } },
      desc: 'Cebinde yeterince kristal tozu taşıyorsan, buzun derinliklerinde gizli bir mezarın kapısı ışıldar.',
      stages: lv => [S('kristalg', lv + 3, [w(el('e2_cag_sovalyesi', 2), e('m_kristal', 5)), w(el('e2_kovan_muhafizi', 2), el('m2_saat_nobetcisi', 2))], { modifiers: { ...FROZEN, enemyAtk: 1.2 } })],
      rewards: { crystals: 160, items: { sandik_kozmik: 1, tier_cekirdek: 1 } },
    }),
  ],
};

// ================================================================= CHAPTER 6 — İhanet
const ch6 = {
  id: 's3-6', name: 'Bölüm 6: İhanet', arena: 'kozmos',
  intro: [
    L('anlatici', 'Bir kapı kapandı. Yankısı bütün yarıklarda dolaştı. Ve o yankının içinde biri gülüyordu.'),
    L('kraliceh', 'Bir evren daha karanlığa düştü. Teşekkürler, sevgili kahramanlar. Seçmeyi çok iyi öğrendiniz.', 'smirk', 'R'),
    L('sancak', 'Kraliçe Hiç. Baştan beri sen miydin?', 'angry', 'L'),
  ],
  outro: [
    L('n3_esik', 'Kara Sancak\'ın sancağı düştü. Ama Kraliçe\'nin tahtı, bütün yansımaların birleştiği yerde.', 'focus', 'R'),
    L('nebra', 'O zaman bütün yansımaları toplayacağız. Bu sefer bizim tarafımızda.', 'focus', 'L'),
  ],
  missions: [
    M(6, 1, {
      name: 'Kapanan Kapı', unlock: cleared('s3-5-8'),
      desc: 'Kapanan evrenin çığlığı kozmosta yankılanıyor. Çığlığın peşinden gelen boşluk sürüsünü durdur.',
      stages: lv => [S('kozmos', lv, [w(e('m2_bosluk_ruhu', 6), e('m2_hiclik_sifacisi', 2)), w(el('e2_bosluk_kahini', 2), e('m2_golge_suikastci', 3))], { modifiers: COSMIC })],
    }),
    M(6, 2, {
      name: 'Arkadan Hançer', hidden: true, unlock: { all: [cleared('s3-6-1'), flag('s3_sancak_guven')] }, reveal: flag('s3_sancak_guven'),
      desc: 'Öteki Sancak\'a güvenmiştin. Kapıları açık bıraktın; şimdi bütün gölge tarikatı içeride. Pusudan sağ çık.',
      cutscene: CS('harabe', [['sancak', 0, -2, 0, 'taunt', 'alt_evren'], ['sancak', 0, 2, 3.1, 'hit']], [
        SH([3, 1.5, 3], [0, 1.6, 0], 4, [
          L('n3_oteki_sancak', 'Bana kapılarını açtın. Benim Sancak\'ım da böyleydi: fazla iyi, fazla saf.', 'smirk', 'R'),
          L('sancak', 'Güvenmek zayıflık değildi. Onu kullanan sensin.', 'hurt', 'L'),
        ]),
      ]),
      stages: lv => [S('harabe', lv + 1, [w(e('m2_golge_suikastci', 6), el('m2_kara_kuzgun', 2)), w(el('e2_tarikat_basrahibi', 2), el('e_golge_sovalye', 2))], { modifiers: { enemyAtk: 1.3, enemySpd: 1.15, heroHp: 0.85 } })],
    }),
    M(6, 3, {
      name: 'Önceden Kurulan Tuzak', hidden: true, unlock: { all: [cleared('s3-6-1'), flag('s3_sancak_suphe')] }, reveal: flag('s3_sancak_suphe'),
      desc: 'Şüphen haklı çıktı. Öteki Sancak\'ın gizli mesajlarını yakaladın; pusuyu tersine çevir ve kendi tuzağında yakala.',
      cutscene: CS('harabe', [['sancak', 0, -2, 0, 'stun', 'alt_evren'], ['nebra', -1.5, 2, 2.6, 'skill_cast'], ['sancak', 1.5, 2, -2.6]], [
        SH([0, 2.2, 5], [0, 1.4, -2], 4, [
          L('nebra', 'Rünlerim her mesajını kaydetti. Hükümdar\'a selam, Kahkahan\'a söz, Prizmora\'ya emir.', 'focus', 'L'),
          L('n3_oteki_sancak', 'Akıllısınız... Ama bu sizi kurtarmaz. Sadece yavaşlatır.', 'angry', 'R'),
        ]),
      ]),
      stages: lv => [S('harabe', lv, [w(e('m2_golge_suikastci', 5), e('m2_golge_rahibi', 3)), w(el('e2_tarikat_basrahibi', 1), el('e_golge_sovalye', 1))], { modifiers: { enemyHp: 0.9, heroAtk: 1.1 } })],
      rewards: { crystals: 100 },
    }),
    M(6, 4, {
      name: 'Gerçek Yüz', type: 'multi', unlock: { any: [cleared('s3-6-2'), cleared('s3-6-3')] },
      desc: 'Öteki Sancak maskesini düşürüyor: o, Ayna Lejyonu\'nun lideri Kara Sancak. Ve Kraliçe Hiç\'in sağ eli.',
      cutscene: CS('kozmos', [['b2_kara_sancak', 0, -5, 0, 'intro'], ['kraliceh', 3, -7, -0.4, 'idle'], ['sancak', 0, 3, 3.1]], [
        SH([0, 1.2, 8], [0, 3, -5], 5, [
          L('b2_kara_sancak', 'Benim evrenimde ilk düşen sendin, Sancak. Ben de senin yerini aldım. Ve kaybettim.', 'angry', 'R'),
          L('kraliceh', 'Ona kaybetmeyi unutturacağımı söyledim. Karşılığında bana evrenler getirdi.', 'smirk', 'R'),
          L('sancak', 'Sana bir ayna tutayım: olduğun şey, korktuğun şey.', 'focus', 'L'),
        ], { 0: 'taunt', 1: 'skill_cast' }),
      ]),
      stages: lv => [
        S('kozmos', lv, [w(e('m2_bosluk_ruhu', 5), e('m2_golge_suikastci', 3))], { modifiers: COSMIC }),
        S('kapi', lv + 1, [w(el('e2_bosluk_kahini', 2), el('e2_tarikat_basrahibi', 1), e('m2_kara_kuzgun', 3))], { modifiers: COSMIC }),
      ],
      setFlags: ['s3_ihanet_acildi'],
    }),
    M(6, 5, {
      name: 'Buzun Elçisi', hidden: true, unlock: { all: [cleared('s3-6-4'), flag('s3_kurtar_buz')] }, reveal: flag('s3_kurtar_buz'),
      desc: 'Kurtardığın Donmuş Evren bir elçi gönderdi: kristal ışığıyla savaşan bir kozmik. Onu Kara Sancak\'ın avcılarından koru.',
      cutscene: CS('kristalg', [['g0108', 0, -1, 0, 'intro'], ['buzkiran', -2, 1, 2.4, 'idle', 'alt_evren']], [
        SH([1.5, 1.8, 4.5], [0, 1.6, -1], 4, [
          L('n3_ayaz', 'Bin yıllık nöbetimi bitirdin. Evrenimin en parlak kristali artık senin yanında.', 'smile', 'L'),
          L('g0108', 'Buz çözüldü, ben de uyandım. Kara Sancak\'ın gölgesini ışığımla bölerim.', 'focus', 'R'),
        ]),
      ]),
      stages: lv => [S('kristalg', lv, [w(e('m2_golge_suikastci', 5), el('m2_kara_kuzgun', 2)), w(el('e2_tarikat_basrahibi', 1), el('e2_bosluk_kahini', 1))])],
      rewards: { unlockHero: 'g0108', crystals: 130 },
      tags: ['ittifak'],
    }),
    M(6, 6, {
      name: 'Kurmaca Elçisi', hidden: true, unlock: { all: [cleared('s3-6-4'), flag('s3_kurtar_oyuncak')] }, reveal: flag('s3_kurtar_oyuncak'),
      desc: 'Kurtardığın Oyuncak Evren bir mühendis gönderdi: Usta Kurmaca\'nın en büyük eseri. Onu Kara Sancak\'ın avcılarından koru.',
      cutscene: CS('lab', [['g0065', 0, -1, 0, 'intro'], ['rokko', -2, 1, 2.4, 'idle', 'animasyonlu']], [
        SH([1.5, 1.8, 4.5], [0, 1.6, -1], 4, [
          L('n3_kurmaca', 'Anahtarımızı geri verdin. Ben de sana en iyi eserimi veriyorum. Dikkat et, çok gürültülüdür!', 'smile', 'L'),
          L('g0065', 'Kurulumum tamam. Hedef: Kara Sancak\'ın gölgeleri. Eğlence modu: açık.', 'smirk', 'R'),
        ]),
      ]),
      stages: lv => [S('lab', lv, [w(e('m2_golge_suikastci', 5), el('m2_kara_kuzgun', 2)), w(el('e2_tarikat_basrahibi', 1), el('e2_hurda_mekanik', 1))])],
      rewards: { unlockHero: 'g0065', crystals: 130 },
      tags: ['ittifak'],
    }),
    M(6, 7, {
      name: 'Hiç\'in Fısıltısı', type: 'battle', unlock: cleared('s3-6-4'), side: true,
      requires: { minPower: 24000 },
      desc: 'Kraliçe Hiç zihnine fısıldıyor; yansımaların seni sarıyor. Bu savaşa yalnızca güçlü bir takım dayanır. (Takım gücü en az 24.000)',
      stages: lv => [S('hiclik', lv + 2, [w(e('m2_bosluk_ruhu', 6), el('e2_bosluk_kahini', 2))], { enemyHeroes: eh(['kraliceh'], lv + 2, 5), modifiers: { enemyHp: 1.5, enemyAtk: 1.2 } })],
      rewards: { shards: { kraliceh: 8 }, crystals: 120 },
    }),
    M(6, 8, {
      name: 'Kara Sancak', type: 'boss', unlock: { all: [cleared('s3-6-4'), { any: [cleared('s3-6-5'), cleared('s3-6-6')] }] },
      desc: 'Kozmik hesaplaşma: Gölge Tarikatı\'nın son duvarı, yeniden toplanan Ayna Lejyonu ve sancağını gölgeye çeviren Kara Sancak.',
      cutscene: CS('kozmos', [['b2_kara_sancak', 0, -6, 0, 'intro'], ['volkar', -3, -5, 0.3, 'idle', 'alt_evren'], ['sirius', 3, -5, -0.3, 'idle', 'alt_evren'], ['sancak', 0, 3, 3.1]], [
        SH([0, 0.9, 9], [0, 3.5, -6], 5, [
          L('b2_kara_sancak', 'Bana bakın: kaybettiğiniz gün olacağınız şey benim.', 'angry', 'R'),
          L('sancak', 'Hayır. Sen kaybettiğin gün vazgeçtiğin şeysin. Ben vazgeçmiyorum.', 'shout', 'L'),
        ], { 0: 'taunt', 3: 'intro' }),
      ]),
      stages: lv => [
        S('harabe', lv, [w(e('m2_golge_suikastci', 5), el('m2_golge_rahibi', 2)), w(el('e2_tarikat_basrahibi', 2))]),
        S('kapi', lv + 1, [], { enemyHeroes: eh(['volkar', 'titanx', 'sirius'], lv + 2, 6), modifiers: MIRROR }),
        S('kozmos', lv + 2, [wb('b2_kara_sancak', 2, e('m2_kara_kuzgun', 3))], { modifiers: { enemyHp: 1.15 } }),
      ],
      setFlags: ['s3_kara_sancak_dustu'],
      rewards: { shards: { sancak: 10, vektor99: 6 } },
    }),
    M(6, 9, {
      name: 'Sancağın Kaderi', type: 'choice', unlock: cleared('s3-6-8'),
      desc: 'Kara Sancak dizlerinin üstünde. Sancağı kırık, sesi titrek. Kararını ver; sonra Kraliçe\'nin onu susturmak için gönderdiği suikastçılarla yüzleş.',
      cutscene: CS('kozmos', [['b2_kara_sancak', 0, -2, 0, 'stun'], ['sancak', 0, 2, 3.1]], [
        SH([2.5, 1.3, 2.5], [0, 1.6, 0], 5, [
          L('b2_kara_sancak', 'Bitir şunu. Benim evrenimde kimse bana ikinci şans vermedi.', 'hurt', 'R'),
          L('sancak', 'Belki de bu yüzden buradasın.', 'focus', 'L'),
        ]),
      ]),
      choice: {
        prompt: 'Kara Sancak\'a ne yapacaksın?',
        options: [
          { text: 'Onu affet', flag: 's3_affet', desc: 'Sancağını geri verirsin. Kefaret yolu uzun, ama belki gizli bir kapı açar.' },
          { text: 'Onu mühürle', flag: 's3_muhur', desc: 'Eşik onu evrenler arası bir hücreye kapatır. Güvenli, ama öfkesi aynalarda büyür.' },
        ],
      },
      stages: lv => [S('kozmos', lv, [w(e('m2_golge_suikastci', 5), el('m2_kara_kuzgun', 3)), w(el('e2_bosluk_kahini', 2))], { modifiers: COSMIC })],
    }),
    M(6, 10, {
      name: 'Kırık Sancak', type: 'battle', hidden: true, unlock: cleared('s3-6-8'),
      reveal: { stars: { id: 's3-6-8', n: 3 } },
      desc: 'Kara Sancak\'ı kusursuz yendiğinde, kırık sancağının parçası bir anıyı gösteriyor: Ayna Evren\'in düştüğü gün.',
      stages: lv => [S('harabe', lv + 3, [w(el('e_golge_sovalye', 3), e('m2_golge_rahibi', 3))], { enemyHeroes: eh(['sancak'], lv + 3, 6), modifiers: { enemyHp: 2, enemyAtk: 1.25 } })],
      rewards: { crystals: 200, items: { sandik_kozmik: 1 } },
      setFlags: ['s3_kirik_sancak_ani'],
    }),
  ],
};

// ================================================================= CHAPTER 7 — Yansımaların Savaşı
const ch7 = {
  id: 's3-7', name: 'Bölüm 7: Yansımaların Savaşı', arena: 'karadelik',
  intro: [
    L('anlatici', 'Kraliçe Hiç bütün yarıkları kendi tahtına bağladı. Kozmos bir ayna salonuna döndü; her yansıma savaşa çağrıldı.'),
    L('n3_esik', 'Yarıklarımın merkezinde bir kara yıldız doğuyor. Ondan önce kapıyı geçmelisiniz.', 'focus', 'R'),
    L('vektor99', 'Gelecekten geliyorum ve size bir sır vereyim: bu savaş kayıtlarda yok. Yani yazmak bize kaldı.', 'smirk', 'L'),
  ],
  outro: [
    L('kraliceh', 'Kapımın önüne kadar geldiniz. İçeri girin. Sizi en sevdiğim aynalarla tanıştıracağım.', 'smirk', 'R'),
    L('sancak', 'Lejyon. Son bir kapı.', 'focus', 'L'),
  ],
  missions: [
    M(7, 1, {
      name: 'Kozmik Fırtına', unlock: cleared('s3-6-9'),
      desc: 'Yarıklar arası fırtına yansıma askerlerini kozmosa saçıyor. İlk hattı kır.',
      stages: lv => [S('kozmos', lv, [w(e('m2_bosluk_ruhu', 6), e('m2_kivilcim_topcusu', 3)), w(el('e2_bosluk_kahini', 2), el('e2_simsek_muhafizi', 1))], { modifiers: COSMIC })],
    }),
    M(7, 2, {
      name: 'Müttefikler Konseyi', type: 'multi', unlock: cleared('s3-7-1'),
      desc: 'Kurtardığın evrenlerin temsilcileri toplanıyor. Toplantı yeri iki kez saldırıya uğrayacak.',
      cutscene: CS('kozmos', [['sancak', 0, 0, 3.1], ['g0093', -2, -1, 0.8], ['g0273', 2, -1, -0.8], ['isik', -1, -3, 0.3, 'idle', 'alt_evren'], ['g0009', 1, -3, -0.3]], [
        SH([0, 3, 7], [0, 1.6, -1.5], 6, [
          L('n3_son_isik', 'Benim evrenim size bir bayrak borçlu.', 'smile', 'R'),
          L('g0093', 'Benimki de bir kapı.', 'focus', 'R'),
          L('sancak', 'Kimse kimseye borçlu değil. Hep birlikte, tek bir tahta karşı.', 'shout', 'L'),
        ], { 0: 'team_pose' }),
      ]),
      stages: lv => [
        S('kozmos', lv, [w(e('m2_golge_suikastci', 5), e('m2_bosluk_ruhu', 4))], { modifiers: COSMIC }),
        S('savas', lv + 1, [w(el('e2_demir_yargic', 1), el('e2_bosluk_kahini', 1), e('m2_kalkan_birimi', 4))], { modifiers: COSMIC }),
      ],
    }),
    M(7, 3, {
      name: 'İki Vektör', type: 'hero_quest', unlock: cleared('s3-7-1'), side: true,
      requires: { heroes: ['vektor', 'vektor99'] },
      desc: 'Şimdiki ve gelecekteki Vektör aynı yarıkta buluşuyor. Halatlarını birleştirip kaos geçidini kapatmaları gerek. (Vektör ve Vektör 2099 takımda olmalı)',
      cutscene: CS('kapi', [['vektor', -1.2, 1, 2.6, 'idle'], ['vektor99', 1.2, 1, -2.6, 'idle'], ['g0143', 0, -3, 0, 'intro']], [
        SH([0, 1.6, 5], [0, 1.4, 0], 5, [
          L('vektor', 'Gelecekteki ben, söyle bakalım: kazanıyor muyuz?', 'smile', 'L'),
          L('vektor99', 'Söyleyemem. Ama halatlarını hâlâ kötü düğümlüyorsun.', 'smirk', 'R'),
          L('g0143', 'Kaos geçidini ben açtım, kapatabilecek tek ikili de sizsiniz. Sonra size katılırım.', 'focus', 'R'),
        ], { 0: 'taunt', 1: 'taunt' }),
      ]),
      stages: lv => [
        S('kapi', lv + 1, [w(e('m2_bosluk_ruhu', 6), el('e2_bosluk_kahini', 1))]),
        S('kapi', lv + 2, [], { enemyHeroes: eh(['vektor', 'vektor99'], lv + 2, 6, 'alt_evren'), modifiers: MIRROR }),
      ],
      rewards: { unlockHero: 'g0143', shards: { vektor: 10, vektor99: 10 }, crystals: 150 },
      tags: ['ittifak'],
    }),
    M(7, 4, {
      name: 'Aynalar Salonu', unlock: cleared('s3-7-2'),
      desc: 'Kraliçe\'nin aynalar salonu her kahramanın yansımasını üretiyor. Aynaları kırarak ilerle.',
      stages: lv => [S('hiclik', lv, [w(e('m2_golge_suikastci', 5), e('m2_kara_kuzgun', 3))], { enemyHeroes: eh(['golge', 'tilki'], lv + 1, 5), modifiers: MIRROR })],
    }),
    M(7, 5, {
      name: 'Boyut Gezginleri', type: 'hero_quest', unlock: cleared('s3-7-2'), side: true,
      requires: { cls: ['boyutlar'] },
      desc: 'Kararsız portallar ancak bir Boyutlar Arası kahramanın sezgisiyle okunur. (Takımda en az bir Boyutlar Arası sınıfı kahraman olmalı)',
      stages: lv => [S('kapi', lv + 1, [w(e('m2_bosluk_ruhu', 6), e('m2_hiclik_sifacisi', 3)), w(el('e2_bosluk_kahini', 3))], { modifiers: { enemySpd: 1.2, enemyAtk: 1.15 } })],
      rewards: { items: { sandik_kozmik: 1, kristal_toz: 25 }, crystals: 120 },
    }),
    M(7, 6, {
      name: 'Ayna Fırtınası', type: 'survival', unlock: cleared('s3-7-4'),
      desc: 'Salonun kalbinde aynalar patlıyor. Eşik yeni bir kapı açana kadar 110 saniye dayan.',
      stages: lv => [S('karadelik', lv, [w(e('m2_bosluk_ruhu', 5), e('m2_golge_suikastci', 4))], { objective: 'survive', timeLimit: 110, modifiers: COSMIC })],
    }),
    M(7, 7, {
      name: 'Çoklu Ronin', type: 'hero_quest', unlock: cleared('s3-7-4'), side: true,
      requires: { heroes: ['samuray'], minPower: 26000 },
      desc: 'Feodal evrenden Kızıl Ronin, aynada kendi kaybettiği düelloyu görüyor. Düelloyu bu kez kazan. (Kızıl Ronin takımda olmalı, takım gücü en az 26.000)',
      stages: lv => [S('tapinak', lv + 2, [w(el('e_golge_sovalye', 2))], { enemyHeroes: eh(['samuray'], lv + 3, 6), modifiers: { enemyHp: 2.2, enemyAtk: 1.25 } })],
      rewards: { shards: { samuray: 15 }, crystals: 150 },
    }),
    M(7, 8, {
      name: 'Kara Yıldızın Ufku', type: 'boss', unlock: cleared('s3-7-6'),
      desc: 'Kozmik üç aşamalı savaş: kara deliğin muhafızları, doğmakta olan kara yıldız ve onu besleyen fırtına devi Tufan.',
      cutscene: CS('karadelik', [['b_hiclik_yildizi', 0, -8, 0, 'intro'], ['sancak', -1.5, 3, 3.1], ['nebra', 1.5, 3, 3.1]], [
        SH([0, 0.8, 9], [0, 5, -8], 5, [
          L('n3_esik', 'Kara yıldız doğarsa bütün yarıklar onun yörüngesine çekilir. Her evren bir taş gibi düşer.', 'hurt', 'R'),
          L('nebra', 'O zaman doğmadan söndüreceğiz.', 'angry', 'L'),
        ]),
      ]),
      stages: lv => [
        S('karadelik', lv, [w(e('m2_bosluk_ruhu', 5), el('e2_bosluk_kahini', 2)), w(el('e2_simsek_muhafizi', 2), e('m2_hiclik_sifacisi', 2))], { modifiers: COSMIC }),
        S('hiclik', lv + 1, [wb('b_hiclik_yildizi', 2, e('m2_bosluk_ruhu', 3))], { modifiers: COSMIC }),
        S('kozmos', lv + 2, [wb('b2_firtina_devi', 2, el('e2_simsek_muhafizi', 1))], { modifiers: { enemyHp: 1.2 } }),
      ],
      setFlags: ['s3_kara_yildiz_sondu'],
      rewards: { shards: { omnar: 5, yildizk: 5 } },
    }),
    M(7, 9, {
      name: 'Kraliçenin Kapısı', unlock: cleared('s3-7-8'),
      desc: 'Tahta giden son kapı. Kraliçe\'nin muhafızları kapıyı kapatmadan geç.',
      stages: lv => [S('kapi', lv, [w(el('e2_bosluk_kahini', 2), e('m2_hiclik_sifacisi', 3)), w(el('e2_tarikat_basrahibi', 2), el('e_golge_sovalye', 2))], { modifiers: COSMIC })],
    }),
    M(7, 10, {
      name: 'Yıldız Bahçesi', type: 'battle', hidden: true, unlock: cleared('s3-7-8'),
      reveal: { power: 28000 },
      desc: 'Takım gücün yeterince yükseldiğinde kara yıldızın küllerinde bir bahçe filizleniyor. Bekçileri yalnızca güçlülere izin veriyor.',
      stages: lv => [S('kozmos', lv + 3, [w(el('e2_bosluk_kahini', 3), el('e2_simsek_muhafizi', 2)), w(el('e2_demir_yargic', 2), el('e2_cag_sovalyesi', 2))], { modifiers: { enemyHp: 1.4, enemyAtk: 1.25 } })],
      rewards: { shards: { omnar: 10, aeon: 5 }, crystals: 220 },
      setFlags: ['s3_yildiz_bahcesi'],
    }),
  ],
};

// ================================================================= CHAPTER 8 — Hiç'in Tahtı
const ch8 = {
  id: 's3-8', name: 'Bölüm 8: Hiç\'in Tahtı', arena: 'karadelik',
  intro: [
    L('anlatici', 'Bütün aynaların birleştiği yer: kara deliğin ufkunda süzülen bir taht. Üstünde, hiçliğin kraliçesi.'),
    L('kraliceh', 'Her evren bir çatlakla ölür. Ben yalnızca çatlakları toplarım. Siz de bir gün benim olacaksınız.', 'smirk', 'R'),
    L('sancak', 'Bugün değil.', 'angry', 'L'),
  ],
  outro: [
    L('n3_esik', 'Yarıklarım kapanıyor. İlk kez acımıyor. Teşekkür ederim, Lejyon.', 'smile', 'R'),
    L('anlatici', 'Boyut Yarığı kapandı. Ama aynalara her bakışta, kahramanlar biraz daha fazlasını gördüler: kim olmadıklarını, ve kim olmayı seçtiklerini.'),
  ],
  missions: [
    M(8, 1, {
      name: 'Taht Yolu', unlock: cleared('s3-7-9'),
      desc: 'Kara deliğin ufkunda süzülen taş yollar. Her adımda yerçekimi seni geri çekiyor; muhafızlar da öyle.',
      stages: lv => [S('karadelik', lv, [w(e('m2_bosluk_ruhu', 6), el('e2_bosluk_kahini', 2)), w(el('e2_tarikat_basrahibi', 2), e('m2_hiclik_sifacisi', 3))], { modifiers: COSMIC })],
    }),
    M(8, 2, {
      name: 'Sancağın Kefareti', hidden: true, unlock: { all: [cleared('s3-8-1'), flag('s3_affet')] }, reveal: flag('s3_affet'),
      desc: 'Affettiğin Kara Sancak geri döndü; Ayna Lejyonu\'nu tahtın önünde durduruyor. Ona yetiş, yansımaları birlikte dağıtın.',
      cutscene: CS('kapi', [['b2_kara_sancak', 0, -1, 3.1, 'intro'], ['sancak', 0, 3, 3.1], ['volkar', -2, -5, 0, 'idle', 'alt_evren']], [
        SH([3, 1.5, 3], [0, 2, -1], 5, [
          L('b2_kara_sancak', 'Bana ikinci şans verdin. Ben de sana bir kapı açık tutuyorum. Geç!', 'shout', 'R'),
          L('sancak', 'Sancağın yine ışık saçıyor.', 'smile', 'L'),
        ]),
      ]),
      stages: lv => [S('kapi', lv, [w(e('m2_golge_suikastci', 4))], { enemyHeroes: eh(['volkar', 'titanx'], lv, 5), modifiers: { enemyHp: 1.1, heroAtk: 1.1 } })],
      rewards: { shards: { sancak: 10 } },
    }),
    M(8, 3, {
      name: 'Mühürlü Öfke', hidden: true, unlock: { all: [cleared('s3-8-1'), flag('s3_muhur')] }, reveal: flag('s3_muhur'),
      desc: 'Mühürlediğin Kara Sancak\'ın öfkesi aynalara sızdı; Ayna Lejyonu ondan güç alıyor. Tahtın önünde daha sert bir savaş.',
      cutscene: CS('kapi', [['volkar', -2, -4, 0, 'taunt', 'alt_evren'], ['sirius', 2, -4, 0, 'idle', 'alt_evren'], ['sancak', 0, 3, 3.1]], [
        SH([0, 1.4, 7], [0, 2, -4], 4, [
          L('n3_ayna_volkar', 'Liderimizi kafese kapattın. Şimdi onun öfkesi bizim fırtınamız!', 'shout', 'R'),
        ], { 0: 'skill_roar' }),
      ]),
      stages: lv => [S('kapi', lv + 1, [w(el('m2_golge_suikastci', 3))], { enemyHeroes: eh(['volkar', 'titanx', 'sirius'], lv + 2, 6), modifiers: { enemyHp: 1.5, enemyAtk: 1.25 } })],
      rewards: { crystals: 120 },
    }),
    M(8, 4, {
      name: 'Hiçliğin Muhafızları', type: 'multi', unlock: { any: [cleared('s3-8-2'), cleared('s3-8-3')] },
      desc: 'Tahtın basamaklarında Boşluk Kültü\'nün kâhinleri ve şifacıları. İki aşamada basamakları temizle.',
      stages: lv => [
        S('hiclik', lv, [w(e('m2_hiclik_sifacisi', 4), e('m2_bosluk_ruhu', 4)), w(el('e2_bosluk_kahini', 3))], { modifiers: COSMIC }),
        S('karadelik', lv + 1, [w(el('e2_bosluk_kahini', 2), el('e2_tarikat_basrahibi', 2), e('m2_golge_rahibi', 3))], { modifiers: COSMIC }),
      ],
    }),
    M(8, 5, {
      name: 'Hiçdev', type: 'boss', unlock: cleared('s3-8-4'),
      desc: 'Kraliçe\'nin kalkanı, boşluktan yoğrulmuş titan: Hiçdev. Onu düşürmeden tahta ulaşılamaz.',
      cutscene: CS('karadelik', [['b2_bosluk_titani', 0, -8, 0, 'intro'], ['sancak', 0, 3, 3.1]], [
        SH([0, 0.6, 9], [0, 6, -8], 5, [
          L('kraliceh', 'Hiçdev, oyuncaklarımı kır. Ama yavaşça. Seyretmek istiyorum.', 'smirk', 'R'),
          L('sancak', 'Lejyon, birlikte vurun! Ne kadar büyükse o kadar sert düşer!', 'shout', 'L'),
        ], { 0: 'skill_roar' }),
      ]),
      stages: lv => [
        S('karadelik', lv, [w(e('m2_bosluk_ruhu', 6), el('e2_bosluk_kahini', 2))], { modifiers: COSMIC }),
        S('karadelik', lv + 1, [wb('b2_bosluk_titani', 2, e('m2_hiclik_sifacisi', 2))], { modifiers: { enemyHp: 1.2 } }),
      ],
      setFlags: ['s3_hicdev_dustu'],
      rewards: { shards: { kraliceh: 8 } },
    }),
    M(8, 6, {
      name: 'Tahtın Önünde', type: 'defense', unlock: cleared('s3-8-5'),
      desc: 'Kraliçe bütün yansımaları çağırıyor. Eşik tahtın kalkanını delene kadar 120 saniye dayan.',
      stages: lv => [S('karadelik', lv, [w(e('m2_golge_suikastci', 5), e('m2_bosluk_ruhu', 5))], { objective: 'survive', timeLimit: 120, modifiers: COSMIC })],
      requires: { teamSize: 3 },
    }),
    M(8, 7, {
      name: 'Son: Buzun Şafağı', type: 'boss', unlock: { all: [cleared('s3-8-6'), flag('s3_kurtar_buz')] }, ending: 'A',
      desc: 'Donmuş Evren\'in buz savaşçıları zamanı yavaşlatıyor. Üç aşamalı final: tahtın kapısı, Kraliçe Hiç ve uyanan Hiçdev.',
      cutscene: CS('karadelik', [['kraliceh', 0, -6, 0, 'intro'], ['sancak', -1.5, 3, 3.1], ['buzkiran', 1.5, 3, 3.1, 'idle', 'alt_evren'], ['g0074', 3, 4, 3.1]], [
        SH([0, 1, 9], [0, 3, -6], 5, [
          L('n3_ayaz', 'Bin yıl zamanı tuttum. Birkaç dakika daha tutmak benim için hiçtir.', 'focus', 'L'),
          L('kraliceh', 'Buz mu? Hiçliğin içinde buz da erir, ufak kahraman.', 'smirk', 'R'),
          L('sancak', 'O zaman eriyene kadar vuracağız!', 'shout', 'L'),
        ], { 0: 'taunt' }),
      ]),
      stages: lv => [
        S('kapi', lv, [w(el('e2_bosluk_kahini', 3), e('m2_bosluk_ruhu', 4)), w(el('e2_cag_sovalyesi', 2), el('e_golge_sovalye', 2))], { modifiers: { ...COSMIC, enemySpd: 0.85 } }),
        S('kozmos', lv + 1, [], { enemyHeroes: eh(['kraliceh'], lv + 2, 6), modifiers: { enemyHp: 2.6, enemyAtk: 1.2, enemySpd: 0.85 } }),
        S('karadelik', lv + 2, [wb('b2_bosluk_titani', 2, el('e2_bosluk_kahini', 2))], { enemyHeroes: eh(['kraliceh'], lv + 2, 6), modifiers: { enemyHp: 1.6, enemyAtk: 1.25, enemySpd: 0.85 } }),
      ],
      setFlags: ['s3_son_a'],
      rewards: { unlockHero: 'g0216', shards: { kraliceh: 15, buzkiran: 10 }, crystals: 400, items: { sandik_kozmik: 2 } },
    }),
    M(8, 8, {
      name: 'Son: Kurmaca Bahar', type: 'boss', unlock: { all: [cleared('s3-8-6'), flag('s3_kurtar_oyuncak')] }, ending: 'B',
      desc: 'Oyuncak Evren\'in kurmalı ordusu yansımaları oyalıyor. Üç aşamalı final: tahtın kapısı, Kraliçe Hiç ve uyanan Hiçdev.',
      cutscene: CS('karadelik', [['kraliceh', 0, -6, 0, 'intro'], ['sancak', -1.5, 3, 3.1], ['rokko', 1.5, 3, 3.1, 'idle', 'animasyonlu'], ['g0158', 3, 4, 3.1]], [
        SH([0, 1, 9], [0, 3, -6], 5, [
          L('n3_kurmaca', 'Kurmalı ordum hazır! Her biri bir şarkı, her şarkı bir yumruk!', 'smile', 'L'),
          L('kraliceh', 'Oyuncaklarla mı geldiniz? Ne kadar dokunaklı.', 'smirk', 'R'),
          L('vektor', 'Dokunaklı olan, yumruk yediğinde yüzünün alacağı ifade olacak.', 'smirk', 'L'),
        ], { 0: 'taunt' }),
      ]),
      stages: lv => [
        S('kapi', lv, [w(el('e2_bosluk_kahini', 3), e('m2_bosluk_ruhu', 4)), w(el('e2_hurda_mekanik', 2), el('e_golge_sovalye', 2))], { modifiers: { ...COSMIC, heroAtk: 1.1 } }),
        S('kozmos', lv + 1, [], { enemyHeroes: eh(['kraliceh'], lv + 2, 6), modifiers: { enemyHp: 2.6, enemyAtk: 1.25, heroAtk: 1.1 } }),
        S('karadelik', lv + 2, [wb('b2_bosluk_titani', 2, el('e2_bosluk_kahini', 2))], { enemyHeroes: eh(['kraliceh'], lv + 2, 6), modifiers: { enemyHp: 1.6, enemyAtk: 1.3, heroAtk: 1.1 } }),
      ],
      setFlags: ['s3_son_b'],
      rewards: { unlockHero: 'g0018', shards: { kraliceh: 15, rokko: 10 }, crystals: 400, items: { sandik_kozmik: 2 } },
    }),
    M(8, 9, {
      name: 'Gizli Son: Kırık Aynanın Barışı', type: 'boss', hidden: true, ending: 'gizli',
      unlock: { all: [{ any: [cleared('s3-8-7'), cleared('s3-8-8')] }, flag('s3_affet'), cleared('s3-2-10'), cleared('s3-6-10'), cleared('s3-7-10')] },
      reveal: { all: [{ any: [cleared('s3-8-7'), cleared('s3-8-8')] }, flag('s3_affet'), cleared('s3-2-10'), cleared('s3-6-10'), cleared('s3-7-10')] },
      requires: { heroes: ['sancak'], minPower: 30000 },
      desc: 'Yemin taşı, kırık sancağın anısı ve yıldız bahçesi aynı gerçeği gösteriyor: Kraliçe Hiç de bir yansımaydı. Asıl yansımayı, kendi evreninin aynasında yen. (Sancak takımda olmalı, takım gücü en az 30.000)',
      cutscene: CS('hiclik', [['kraliceh', 0, -5, 0, 'idle', 'alt_evren'], ['b2_kara_sancak', -2, 2, 2.6], ['sancak', 2, 2, -2.6]], [
        SH([0, 1.4, 7], [0, 2.2, -5], 6, [
          L('n3_hic_yansima', 'Beni nihayet buldunuz. Her evrende bir Hiç var. Ben, hepsinin aynasıyım.', 'neutral', 'R'),
          L('b2_kara_sancak', 'Bana kaybetmeyi unutturacağını söylemiştin. Ama bana sadece kaybetmeyi öğrettin.', 'angry', 'L'),
          L('sancak', 'İki sancak, tek bir ayna. Kır onu!', 'shout', 'L'),
        ], { 1: 'skill_cast', 2: 'skill_cast' }),
      ]),
      stages: lv => [
        S('hiclik', lv, [w(el('e2_bosluk_kahini', 3), el('e2_tarikat_basrahibi', 2)), w(el('e_golge_sovalye', 3))], { modifiers: { enemyHp: 1.4, enemyAtk: 1.3 } }),
        S('kapi', lv, [], { enemyHeroes: eh(['kraliceh', 'volkar', 'sirius'], lv + 2, 6), modifiers: { enemyHp: 1.8, enemyAtk: 1.3 } }),
        S('karadelik', lv + 2, [wb('b2_kadim_hukumdar', 0, el('e2_bosluk_kahini', 2)), wb('b2_bosluk_titani', 0)], { enemyHeroes: eh(['kraliceh'], lv + 2, 6), modifiers: { enemyHp: 2.2, enemyAtk: 1.35 } }),
      ],
      setFlags: ['s3_son_gizli'],
      rewards: { unlockHero: 'g0099', shards: { kraliceh: 25, aeon: 10 }, crystals: 600, items: { sandik_kozmik: 3, tier_cekirdek: 3 } },
    }),
  ],
};

// ================================================================= SAGA
export const SAGA = {
  id: 'saga3', name: 'Boyut Yarığı', color: '#8a5cff',
  desc: 'Gökyüzünde açılan ayna çatlakları kahramanları alternatif evrenlere çekiyor: karanlık yansımalar, kötülerin kazandığı bir dünya, kurmalı bir oyuncak evren ve zamanında donmuş bir evren. Bir yansımaya güvenecek misin? Hangi evreni kurtaracaksın?',
  unlock: SAGA_UNLOCK,
  lockText: 'Zaman Savaşları\'nın 4. bölüm finalini tamamla.',
  levelRange: [60, 110],
  npcs: NPCS,
  chapters: [ch1, ch2, ch3, ch4, ch5, ch6, ch7, ch8],
  endings: {
    A: {
      id: 'A', name: 'Buzun Şafağı', mission: 's3-8-7', flag: 's3_kurtar_buz', color: '#bfe8ff',
      desc: 'Donmuş Evren\'i kurtardın. Ayaz Buzkıran\'ın bin yıllık nöbeti bitti; Kraliçe Hiç\'in tahtı buzun içinde parçalandı.',
      lines: [
        L('n3_ayaz', 'Buz çözüldü. İlk kez bin yıl sonra bir kuşun sesini duydum.', 'smile', 'R'),
        L('buzkiran', 'Ben de seni duydum. Artık yalnız değilsin.', 'smile', 'L'),
        L('anlatici', 'Oyuncak Evren\'in kapısı kapandı. Bazen geceleri, uzaklardan bir kurma anahtarının tıkırtısı duyuluyor.'),
      ],
    },
    B: {
      id: 'B', name: 'Kurmaca Bahar', mission: 's3-8-8', flag: 's3_kurtar_oyuncak', color: '#ffcf3c',
      desc: 'Oyuncak Evren\'i kurtardın. Usta Kurmaca anahtarı herkesin kalbine dağıttı; Kraliçe Hiç\'in tahtı bir müzik kutusu gibi sustu.',
      lines: [
        L('n3_kurmaca', 'Artık hiçbir oyuncağın anahtarı başkasında değil. Kendi kendilerini kuruyorlar!', 'smile', 'R'),
        L('vektor', 'Minik ben bana el salladı. Bu, hayatımın en garip mutlu anı.', 'smile', 'L'),
        L('anlatici', 'Donmuş Evren\'in kapısı kapandı. Bazen geceleri, camlarda kendiliğinden buz çiçekleri açıyor.'),
      ],
    },
    gizli: {
      id: 'gizli', name: 'Kırık Aynanın Barışı', mission: 's3-8-9', flag: 's3_affet', color: '#c03cff',
      desc: 'Kara Sancak\'ı affettin, bütün gizli izleri topladın ve asıl yansımayı kırdın. Kara Sancak, sancağını Ayna Evren\'e geri götürdü.',
      lines: [
        L('b2_kara_sancak', 'Evrenime dönüyorum. Bu sefer düşen ilk kişi olmayacağım. Ayağa kalkan ilk kişi olacağım.', 'smile', 'R'),
        L('sancak', 'Sancağın hep ışık saçsın, kardeşim.', 'smile', 'L'),
        L('n3_esik', 'Yarıklarım kapanmıyor artık. İyileşiyor. Bu ikisi aynı şey değil.', 'smile', 'R'),
      ],
    },
  },
};

/** flat id → mission lookup for this saga (engine builds its own too; handy for tests/tools) */
export const MISSIONS3 = Object.fromEntries(SAGA.chapters.flatMap(c => c.missions.map(m => [m.id, m])));

export default SAGA;
