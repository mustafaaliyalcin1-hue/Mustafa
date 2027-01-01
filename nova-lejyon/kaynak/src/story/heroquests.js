// NOVA LEJYON v2 — Kahraman Hikâyeleri + Sınıf Yolları (owner: heroquests). Pure data + pure builders, Node-safe.
//
// Exports:
//   HERO_QUESTS     Saga { id:'kahraman', name:'Kahraman Hikâyeleri', desc, color, unlock, chapters:[33] } — one chapter per
//                   hand-made hero, 3-5 missions 'hq-<heroId>-<n>' telling that hero's backstory (CONTRACT_V2 §9 schema).
//   QUEST_CHAINS    12 class chains (one per class). It is an ARRAY of Chapter-shaped chains
//                   ({ id:'cq-<cls>', cls, name, title, mentor, unlockHero, unlockHeroName, arena, intro, outro, missions:[6] })
//                   AND it also carries Saga fields (id:'sinif', name, desc, color, unlock, chapters === itself) so an engine
//                   may treat it either as a list of chains or as one more saga. Missions 'cq-<cls>-<n>'; the last one's
//                   rewards.first.unlockHero = the first generated hero of that class (from data/heroes.js heroesByClass).
//   CLASS_QUESTS    the same chains as an ordinary Saga object (id 'sinif') — use this OR QUEST_CHAINS, not both.
//   CHAIN_UNLOCKS   { cls: generatedHeroId|null }
//   QUEST_MISSION   { missionId: Mission } for every mission in both, ALL_QUEST_MISSIONS (array)
//   finalQuestOf(heroId) → 'hq-<id>-<N>' (mission that grants the hero's gizli costume), heroQuestChapter(heroId) → Chapter|null
//   chainOf(cls) → chain|null
//
// Notes for the engine/UI:
//   - Every StageCfg carries `arena` (may be a v2 arena id) + `arenaAlt` (a v1 arena id that always exists). Chapters and
//     cutscenes carry the same pair. battle.js builds arenas through arenaRegistry (falls back by itself), so `arena` is safe;
//     `arenaAlt` is only for screens that want a v1-only preview.
//   - Extra reward keys beyond progression.grant(): `costume:{hero, tier:'gizli'}` (final hero-quest mission) and
//     `unlockHero:<id>` (final class-chain mission). Both live only in rewards.first.
//   - Every mission has `dialogue:[Line]` (pre-battle talk); first & last missions of every chapter also have `cutscene`.
//   - `hero` (hero quests) / `cls` (class chains) are set on chapters and missions for filtering.
import * as Reg from '../data/heroes.js';
import { ROSTER } from '../data/roster.js';

// ------------------------------------------------------------------ shared tables
const V1_ARENAS = ['sehir', 'ussu', 'buzul', 'volkan', 'uzay', 'orman', 'zaman', 'hiclik', 'kule', 'arena'];
/** v2 arena id → v1 arena that looks closest (used as arenaAlt). */
export const ARENA_ALT = {
  gemi: 'uzay', lab: 'ussu', harabe: 'sehir', gezegen: 'orman', tapinak: 'zaman',
  kozmos: 'hiclik', kapi: 'zaman', savas: 'arena', kristalg: 'orman', karadelik: 'hiclik',
};
const altOf = (a) => (V1_ARENAS.includes(a) ? a : (ARENA_ALT[a] || 'sehir'));

/** Enemy packs (ids exist in models/enemies.js; m2_/e2_/b2_ are non-enumerable there but valid). */
export const PACKS = {
  robot:   { m: ['m_robot', 'm_drone', 'm2_kalkan_birimi', 'm2_kivilcim_topcusu', 'm2_tamir_dronu'], e: ['e_komutan', 'e_dev_robot', 'e2_demir_yargic', 'e2_simsek_muhafizi'] },
  golge:   { m: ['m_golge', 'm2_golge_suikastci', 'm2_kara_kuzgun', 'm2_golge_rahibi'], e: ['e_golge_sovalye', 'e_buyucu', 'e2_tarikat_basrahibi'] },
  bocek:   { m: ['m_bocek', 'm2_igne_ari', 'm2_asit_tukuren', 'm2_siskin_kese'], e: ['e2_kovan_muhafizi'] },
  zaman:   { m: ['m_zaman', 'm2_saat_nobetcisi', 'm2_kum_okcusu'], e: ['e2_cag_sovalyesi'] },
  bosluk:  { m: ['m2_bosluk_ruhu', 'm2_hiclik_sifacisi', 'm_golge'], e: ['e2_bosluk_kahini', 'e_buyucu'] },
  cete:    { m: ['m2_cete_kabadayisi', 'm2_cete_tetikcisi', 'm_nisanci', 'm2_patlayici_kurye'], e: ['e2_kizil_patron', 'e2_hurda_mekanik'] },
  lav:     { m: ['m_lav', 'm_kristal', 'm_drone'], e: ['e_dev_robot', 'e2_kizil_patron'] },
  kristal: { m: ['m_kristal', 'm_lav', 'm2_bosluk_ruhu'], e: ['e2_bosluk_kahini', 'e_buyucu'] },
};

const COST = Object.fromEntries(ROSTER.map(r => [r.id, r.shardCost]));
const HERO_IDS = new Set(ROSTER.map(r => r.id));
const isHeroId = (id) => HERO_IDS.has(id) || /^g\d{4}$/.test(String(id));

// ------------------------------------------------------------------ small builders
const r100 = (n) => Math.max(100, Math.round(n / 100) * 100);
/** Rough recommended team power (3 heroes) for an enemy level and star count. */
function recPowerFor(level, stars) { return r100(3 * 700 * (1 + 0.08 * (level - 1)) * (1 + 0.15 * (Math.max(1, stars) - 1))); }

const mkLine = (who, text, expr) => {
  const o = { who, text, side: who === 'anlatici' ? undefined : (isHeroId(who) ? 'L' : 'R') };
  if (expr) o.expr = expr;
  if (!o.side) delete o.side;
  return o;
};
const lines = (arr) => (arr || []).map(x => mkLine(x[0], x[1], x[2]));

function pickM(pack, k) { const P = PACKS[pack] || PACKS.robot; return P.m[((k % P.m.length) + P.m.length) % P.m.length]; }
function pickE(pack, k) { const P = PACKS[pack] || PACKS.robot; return P.e[((k % P.e.length) + P.e.length) % P.e.length]; }

/** Standard kill stage: 2-3 waves, elites from the 2nd mission on. */
function killStage(arena, pack, L, i, nWaves = 3, seed = 0) {
  const base = 3 + Math.min(3, i);
  const waves = [];
  for (let w = 0; w < nWaves; w++) {
    const enemies = [{ id: pickM(pack, seed + i + w), level: L, count: base + (w === nWaves - 1 ? 1 : 0) }];
    if (w > 0) enemies.push({ id: pickM(pack, seed + i + w + 1), level: L, count: Math.max(2, base - 2) });
    if (w === nWaves - 1 && (i > 0 || nWaves > 2)) enemies.push({ id: pickE(pack, seed + i + w), level: L + 1, count: 1, elite: true });
    waves.push({ enemies });
  }
  return { arena, arenaAlt: altOf(arena), enemyLevel: L, objective: 'kill', waves };
}
function survivalStage(arena, pack, L, i, seed = 0) {
  return {
    arena, arenaAlt: altOf(arena), enemyLevel: L, objective: 'survive', timeLimit: 70 + 10 * Math.min(5, i),
    waves: [
      { enemies: [{ id: pickM(pack, seed + i), level: L, count: 4 + Math.min(2, i) }, { id: pickM(pack, seed + i + 1), level: L, count: 2 }] },
      { enemies: [{ id: pickM(pack, seed + i + 2), level: L, count: 4 + Math.min(3, i) }, { id: pickE(pack, seed + i), level: L + 1, count: 1, elite: true }] },
    ],
  };
}
function bossStage(arena, pack, L, i, boss, seed = 0, mods) {
  const st = {
    arena, arenaAlt: altOf(arena), enemyLevel: L, objective: 'boss',
    waves: [
      { enemies: [{ id: pickM(pack, seed + i), level: L, count: 3 + Math.min(3, i) }, { id: pickM(pack, seed + i + 1), level: L, count: 2 }] },
      { enemies: [{ id: pickM(pack, seed + i + 2), level: L, count: 2 }], boss: { id: boss, level: L + 3 } },
    ],
  };
  if (i >= 2) st.waves[0].enemies.push({ id: pickE(pack, seed + i), level: L + 1, count: 1, elite: true });
  if (mods) st.modifiers = mods;
  return st;
}
function rivalStage(arena, pack, L, i, rivals, stars = 3, seed = 0) {
  return {
    arena, arenaAlt: altOf(arena), enemyLevel: L, objective: 'kill',
    enemyHeroes: rivals.map((heroId, k) => ({ heroId, level: L + 1 + k, stars })),
    waves: [{ enemies: [{ id: pickM(pack, seed + i), level: L, count: 3 }, { id: pickM(pack, seed + i + 1), level: L, count: 2 }] }],
  };
}

/** In-engine cutscene definition (cutscene.js schema) built from a list of Lines. */
export function makeCutscene(arena, lineList, lead) {
  const speakers = [];
  if (lead) speakers.push(lead);
  for (const ln of lineList) if (ln.who !== 'anlatici' && !speakers.includes(ln.who)) speakers.push(ln.who);
  const cast = speakers.slice(0, 5);
  const heroes = cast.filter(isHeroId), foes = cast.filter(id => !isHeroId(id));
  const HX = [0, -1.8, 1.8, -3.4], FX = [0, 2.2, -2.2, 3.8];
  const actors = [];
  heroes.forEach((id, k) => actors.push({ id, pos: [HX[k] ?? k, 3], facing: Math.PI, anim: 'idle' }));
  foes.forEach((id, k) => {
    const big = /^b2?_/.test(id);
    actors.push({ id, pos: [FX[k] ?? -k, big ? -5 : -3], facing: 0, anim: 'idle' });
  });
  // facing: toward the other group's centre (atan2(dx, dz), rig faces +Z at 0)
  const cen = (arr) => arr.length ? arr.reduce((a, x) => [a[0] + x.pos[0] / arr.length, a[1] + x.pos[1] / arr.length], [0, 0]) : [0, 0];
  const hA = actors.filter(a => isHeroId(a.id)), fA = actors.filter(a => !isHeroId(a.id));
  const hc = cen(hA), fc = fA.length ? cen(fA) : [0, -3];
  for (const a of actors) {
    const t = isHeroId(a.id) ? fc : hc;
    a.facing = Math.round(Math.atan2(t[0] - a.pos[0], t[1] - a.pos[1]) * 1000) / 1000;
  }
  const seen = new Set();
  const shots = lineList.map((ln) => {
    const idx = actors.findIndex(a => a.id === ln.who);
    const dur = Math.min(6.5, Math.round((2.2 + ln.text.length * 0.045) * 10) / 10);
    if (idx < 0) {
      return { cam: { from: [0, 5.2, 11], to: [0, 4, 8.5], look: [0, 1.3, 0], dur }, lines: [ln] };
    }
    const a = actors[idx];
    const big = /^b2?_/.test(a.id);
    const fx = Math.sin(a.facing), fz = Math.cos(a.facing);
    const sx = fz, sz = -fx; // side vector
    const d = big ? 6 : 3.2, h = big ? 3.2 : 1.7, lookY = big ? 2.8 : 1.5;
    const r2 = (v) => Math.round(v * 100) / 100;
    const shot = {
      cam: {
        from: [r2(a.pos[0] + fx * d + sx * 1.3), h, r2(a.pos[1] + fz * d + sz * 1.3)],
        to: [r2(a.pos[0] + fx * (d - 0.7) + sx * 1.0), r2(h - 0.1), r2(a.pos[1] + fz * (d - 0.7) + sz * 1.0)],
        look: [a.pos[0], lookY, a.pos[1]], dur,
      },
      lines: [ln],
    };
    const clip = !seen.has(a.id) ? (isHeroId(a.id) ? 'intro' : 'taunt') : (ln.expr === 'shout' ? 'taunt' : null);
    seen.add(a.id);
    if (clip) shot.anims = { [idx]: clip };
    return shot;
  });
  return { arena, arenaAlt: altOf(arena), actors, shots };
}

// ------------------------------------------------------------------ hero quest content (33 hand-made heroes)
// Mission spec: n name, d desc, a arena, p enemy pack, b boss id (final), t 'survival'|'multi', r rival hero ids, l lines [who,text,expr]
const HQ = {
  titanx: {
    t: 'Demir Dahi: İlk Zırh', a: 'lab',
    in: "Titan-X'in zırhı bir gecede doğmadı. Her vida, her devre bir hatadan ders alınarak takıldı. Ve o hatalardan biri şimdi şehrin üstünde yürüyor.",
    out: "Demir Han benim eski çizimlerimden doğdu. Artık her modelim, onu bir daha kopyalayamayacakları kadar akıllı.",
    m: [
      { n: 'Atölyede Alarm', a: 'lab', p: 'robot', d: "Gece yarısı atölyeye sızan Demir Er'ler zırhın ilk çizimlerini kaçırmaya çalışıyor. Prototip zırhla onları durdur.",
        l: [['anlatici', "Saat gece yarısını geçmişti; atölyenin alarmı ilk kez gerçek bir tehdit için çaldı."], ['titanx', "Prototip zırh yüzde kırk şarjlı. Yeter de artar bile.", 'smirk'], ['m_robot', "Hedef: çizimler. Direniş: önemsiz."], ['titanx', "Önemsiz mi? Sana önemsizin ne olduğunu göstereyim!", 'angry']] },
      { n: 'Hurdacı Pazarı', a: 'sehir', p: 'cete', d: "Çalınan çizimler Kızıl Çete'nin karaborsasında satışa çıkmış. Hurda Mekanik'i bul ve tasarımların izini sür.",
        l: [['titanx', "Benim tasarımım bir tezgâhta, indirimde. Bu artık kişisel.", 'angry'], ['e2_hurda_mekanik', "Alıcısı çoktan geldi, dahi. Demir Lejyon iyi para verdi!"]] },
      { n: "Mark Sıfır'ın Hayaleti", a: 'ussu', p: 'robot', t: 'multi', d: "Demir Lejyon çizimlerden devasa Kuşatma Robotları üretmiş. Kendi eski fikirlerinle iki aşamada yüzleş.",
        l: [['titanx', "Bu benim ilk zırhımın gövdesi... ama içinde vicdan yok.", 'surprised'], ['e_dev_robot', "Yaratıcı tespit edildi. İmha protokolü."]] },
      { n: "Demir Han'ın Fabrikası", a: 'ussu', p: 'robot', b: 'b_robot_imparator', d: "Fabrikanın kalbinde, Titan-X'in kayıp çizimlerinden doğan Demir Han bekliyor. Üretim bandını durdur ve imparatoru devir.",
        l: [['anlatici', "Fabrikanın ritmi bir kalp atışı gibiydi; her atışta yeni bir demir asker doğuyordu."], ['b_robot_imparator', "Beni sen çizdin, yaratıcı. Şimdi ben seni sileceğim."], ['titanx', "Ben seni çizmedim. Ben bir zırh çizdim; sen onu yanlış okudun.", 'focus'], ['titanx', "Reaktör tam güç. Son sürüm devrede!", 'shout']] },
    ],
  },
  volkar: {
    t: 'Fırtınanın Oğlu: Susan Gök', a: 'buzul',
    in: "Kuzey dağlarında gök gürültüsü yüzyıllardır hiç susmamıştı. Bir sabah sustu; Volkar o sessizliğin bir hırsızlık olduğunu biliyordu.",
    out: "Fırtına evine döndü. Artık kimse gökyüzünü zincire vuramaz.",
    m: [
      { n: 'Susan Gök', a: 'buzul', p: 'cete', d: "Fırtına kalesinin çevresinde Kızıl Çete'nin adamları dolaşıyor. Gökyüzünün neden sustuğunu öğren.",
        l: [['anlatici', "Fırtına kalesinin çanları çalmıyordu; çünkü onları çaldıracak rüzgâr yoktu."], ['volkar', "Göğün sesi kesilmiş... Bu doğal değil.", 'focus'], ['m2_cete_kabadayisi', "Kaleyi boşalt! Patron artık fırtınanın sahibi!"], ['volkar', "Fırtınanın sahibi olmaz. Sadece oğlu olur.", 'angry']] },
      { n: 'Şimşek Kaçakçıları', a: 'sehir', p: 'robot', d: "Çalınan şimşekler şişelere hapsedilip şehre taşınıyor. Kaçakçı konvoyunu dağıt.",
        l: [['volkar', "Her şişede bir parça gökyüzü var. Hepsini serbest bırakacağım."], ['e2_simsek_muhafizi', "Bu yük Tufan'a gidiyor. Geri dur!"]] },
      { n: 'Bulutların Üstünde', a: 'kule', p: 'robot', t: 'survival', d: "Tufan'ın kulesine tırmanırken zincirlenmiş fırtınanın kendisi sana saldırıyor. Fırtınaya dayan.",
        l: [['volkar', "Gökyüzü beni tanımıyor... Bu fırtına zincirlenmiş, öfkeli.", 'hurt'], ['anlatici', "Kulenin tepesinde rüzgâr bıçak gibi kesiyordu."]] },
      { n: "Tufan'la Yüzleşme", a: 'buzul', p: 'cete', b: 'b2_firtina_devi', d: "Çalınan fırtınayı göğsüne bağlayan dev Tufan, kuzeyin göğünü ele geçirmek üzere. Glaiveni kaldır ve göğü özgür bırak.",
        l: [['b2_firtina_devi', "Küçük fırtına çocuğu! Gök artık benim sesimle gürlüyor!"], ['volkar', "O ses senin değil. Ödünç aldığın her şimşeği geri alacağım.", 'angry'], ['anlatici', "İlk şimşek Volkar'ın glaivesine düştü; gökyüzü sahibini hatırladı."], ['volkar', "Gökyüzü, öfkeni indir!", 'shout']] },
    ],
  },
  granit: {
    t: 'Yürüyen Dağ: Çekirdek Deneyi', a: 'volkan',
    in: "Dr. Kaya Demirtaş bir zamanlar yalnızca taşları dinleyen bir jeologdu. Yer çekirdeği deneyi onu bir dağa çevirdi; deneyi finanse edenler ise hiç ortadan kaybolmadı.",
    out: "Çekirdek artık güvende. Ben de... sanırım kendimle barıştım.",
    m: [
      { n: 'Çekirdek Laboratuvarı', a: 'lab', p: 'robot', d: "Granit'in kazayı yaşadığı eski laboratuvarda makineler yeniden çalışıyor. İçeri gir ve kimin döndüğünü bul.",
        l: [['anlatici', "Laboratuvarın kapısı kazadan sonra ilk kez açıldı."], ['granit', "Burada her şey başladı. Sakin ol, Kaya. Sakin.", 'hurt'], ['m2_kalkan_birimi', "İzinsiz giriş. Numune tespit edildi: Granit."], ['granit', "Numune mi? NUMUNE Mİ?!", 'angry']] },
      { n: 'Öfke Kontrolü', a: 'harabe', p: 'cete', t: 'survival', d: "Çete, Granit'i öfkelendirip şehrin ortasında kontrolden çıkarmak istiyor. Saldırılara dayan ama kendini kaybetme.",
        l: [['m2_cete_tetikcisi', "Hadi koca taş, biraz kızsana!"], ['granit', "Nefes al... say... Bir, iki... Üçte dağılırsınız.", 'focus']] },
      { n: 'Bazalt Mağaraları', a: 'volkan', p: 'lav', t: 'multi', d: "Öğütgeç adlı devasa sondaj makinesi dünyanın çekirdeğine doğru kazıyor. Mağaralardaki koruyucuları iki katta temizle.",
        l: [['granit', "Kaya titriyor. Biri çekirdeği deliyor.", 'focus'], ['anlatici', "Mağaranın derinliklerinden metal bir uğultu yükseliyordu."]] },
      { n: 'Öğütgeç', a: 'volkan', p: 'robot', b: 'b2_dunya_yiyen', d: "Öğütgeç çekirdeğe ulaşırsa yer kabuğu yarılacak. Dağın gücünü serbest bırak ve makineyi parçala.",
        l: [['b2_dunya_yiyen', "Çekirdek enerjisi yüzde doksan. Engel: biyolojik kaya."], ['granit', "Ben engel değilim. Ben bu dağın ta kendisiyim.", 'focus'], ['anlatici', "Granit'in çatlaklarından lav taştı; ilk kez öfkesi ona değil, ona hizmet ediyordu."], ['granit', "ARTIK YETER! EZERİM!", 'shout']] },
    ],
  },
  sancak: {
    t: 'Şafağın Sancaktarı: Son Yemin', a: 'tapinak',
    in: "Şafak Tarikatı'nın yüz şövalyesinden geriye yalnızca bir sancak kaldı. Bir de karanlığa dönen kayıp bir kardeş.",
    out: "Kara bayrak yere düştü. Kardeşim, ışığı bir gün yeniden bulacaksın; ben bekleyeceğim.",
    m: [
      { n: "Tarikat'ın Harabeleri", a: 'tapinak', p: 'golge', d: "Şafak Tarikatı'nın yıkık kalesinde gölge rahipleri eski yeminleri lanetliyor. Kutsal avluyu geri al.",
        l: [['anlatici', "Kalenin duvarlarında yüz şövalyenin adı yazılıydı; doksan dokuzunun üstü çizilmişti."], ['sancak', "Bu taşlar benim evimdi. Işığını geri vereceğim.", 'focus'], ['m2_golge_rahibi', "Yemin bozuldu, sancaktar. Kardeşin artık bizimle."], ['sancak', "Hangi kardeşim?", 'surprised']] },
      { n: 'Yaralılara Işık', a: 'harabe', p: 'golge', t: 'survival', d: "Tarikat'ın saldırısından kaçan köylüler harabelerde mahsur kaldı. Sancağını dik ve onları korurken dayan.",
        l: [['sancak', "Arkamda durun! Sancak dikildiği yerde kimse yalnız değildir.", 'shout'], ['m2_golge_suikastci', "Işığını söndürünce hepsi bizim olacak."]] },
      { n: 'Kara Sancak', a: 'tapinak', p: 'golge', b: 'b2_kara_sancak', d: "Tarikat'ın kayıp kardeşi, artık kara bir bayrak taşıyan Kara Sancak olarak dönüyor. Işık ile gölge bayrakları son kez çarpışsın.",
        l: [['b2_kara_sancak', "Hepimiz düştük, kardeşim. Sen sadece fark etmedin."], ['sancak', "Ben düşmedim. Ben kaldırdım. Senin bayrağını da kaldıracağım.", 'focus'], ['anlatici', "İki sancak yıkık avlunun ortasında karşı karşıya dikildi."], ['sancak', "Sancağın ışığı altında birleşin!", 'shout']] },
    ],
  },
  okcu: {
    t: 'Şaşmaz Ok: Ustanın Ormanı', a: 'orman',
    in: "Atmaca'nın ustası ona tek bir şey öğretti: ormanı dinle. Bir gün orman vızıltıdan başka bir şey söylemez oldu.",
    out: "Orman yine konuşuyor. Ustam duysaydı gülümserdi.",
    m: [
      { n: 'Rüzgârı Okumak', a: 'orman', p: 'bocek', d: "Ustanın ormanında yapraklar erken dökülüyor. Böceklerin izini sür ve ilk sürüyü avla.",
        l: [['anlatici', "Ormanın kuşları susmuştu; onların yerine binlerce kanat vızıldıyordu."], ['okcu', "Rüzgâr ters esiyor... ve böcek kokuyor.", 'focus'], ['m_bocek', "Kkkrrr!"], ['okcu', "Yayım gergin, nişanım sabit."]] },
      { n: 'Avcının İzi', a: 'orman', p: 'bocek', t: 'multi', d: "İğne Arılar ustanın eski kulübesini yuva yapmış. Kulübeyi kurtar ve ustanın son notunu bul.",
        l: [['okcu', "Ustamın kulübesi... Duvara bir şey kazınmış: 'Kovanın kalbi doğuda.'", 'surprised'], ['m2_igne_ari', "Vızzz!"]] },
      { n: 'Kovanın Kalbi', a: 'orman', p: 'bocek', b: 'b2_kovan_imparatorice', d: "Ormanı yutan kovanın imparatoriçesi Vızırana ağaçların arasında bekliyor. Tek ok, tek şans.",
        l: [['b2_kovan_imparatorice', "Orman artık kovanındır, küçük okçu."], ['okcu', "Hiçbir ok boşa gitmez. Senin için de bir tane ayırdım.", 'smirk'], ['anlatici', "Atmaca nefesini tuttu; rüzgâr bir an için durdu."], ['okcu', "Gökyüzü oklarla dolsun!", 'shout']] },
    ],
  },
  gece: {
    t: 'Sessiz Kanat: Kuzgun Ağı', a: 'sehir',
    in: "Gece Kuşu'nun gizli dosyasında tek bir isim vardı: Karanmor. Yıllardır bu isme ulaşmak için sessizce çalışıyordu.",
    out: "Dosya kapandı. Ama gece hâlâ uzun, ben de hâlâ uyanığım.",
    m: [
      { n: 'Çatıdaki Sis', a: 'sehir', p: 'golge', d: "Gece devriyesinde bir gölge kuryesi şifreli bir mesaj taşıyor. Sis bombanı at ve mesajı ele geçir.",
        l: [['anlatici', "Şehrin en yüksek çatısına sis çöktü."], ['gece', "Sessiz ol... gölgeler dinliyor.", 'focus'], ['m_golge', "Ssss... mesaj... efendiye..."], ['gece', "Efendine benim de bir mesajım var. Ama önce seninkini okuyacağım.", 'smirk']] },
      { n: 'Kuzgun Ağı', a: 'harabe', p: 'golge', d: "Kara Kuzgunlar şehirdeki her muhbiri izliyor. Ağı çökert ve muhbirlerini kurtar.",
        l: [['gece', "Kuzgunlar göz demek. Önce gözleri kör edelim.", 'focus'], ['m2_kara_kuzgun', "Kraa! Sessiz Kanat burada!"]] },
      { n: 'Başrahibin Defteri', a: 'tapinak', p: 'golge', t: 'multi', d: "Tarikat Başrahibi'nin tapınağında Karanmor'un planlarını içeren bir defter saklanıyor. İki kat aşağı in ve defteri çal.",
        l: [['e2_tarikat_basrahibi', "Defteri okursan aklını yitirirsin, kuşçuk."], ['gece', "Akıl mı? Ben zaten gece mesaisindeyim.", 'smirk']] },
      { n: 'Karanmor', a: 'sehir', p: 'golge', b: 'b_golge_lordu', d: "Defterdeki plan açık: Karanmor şehrin bütün ışıklarını tek gecede söndürecek. Ondan önce davran.",
        l: [['anlatici', "Şehrin ışıkları birer birer sönerken Gece Kuşu kanatlarını açtı."], ['b_golge_lordu', "Bütün gece benimdir, kanatlı. Sen de."], ['gece', "Yanılıyorsun. Gece benim mesai saatim.", 'focus'], ['gece', "Sis çöktü. Artık av sizsiniz.", 'shout']] },
    ],
  },
  bozkurt: {
    t: 'Bozkırın Ruhu: Ataların Yolu', a: 'buzul',
    in: "Bozkurt'un ataları bozkırın rüzgârında yaşar. Ama bir kış rüzgâr ağlamaya başladı: biri ruhları kafese kapatıyordu.",
    out: "Atalarım yeniden rüzgârda koşuyor. Sürü tamamlandı.",
    m: [
      { n: 'Ağlayan Rüzgâr', a: 'buzul', p: 'golge', d: "Bozkırın ortasında hayalet kurtlar zincire vurulmuş. Gölge rahiplerini kovala ve ilk ruhu kurtar.",
        l: [['anlatici', "Karlı bozkırda uzun, kırık bir uluma yankılandı."], ['bozkurt', "Bu uluma... bir yardım çağrısı.", 'focus'], ['m2_golge_rahibi', "Ruhlar güzel bir enerji kaynağı, vahşi."], ['bozkurt', "Atalarım kaynak değil. Atalarım SÜRÜ!", 'angry']] },
      { n: 'Ataların Kurganı', a: 'tapinak', p: 'golge', d: "Kurganların arasında Kırıkkanat'ın şövalyeleri mezarları kazıyor. Kurganı koru.",
        l: [['bozkurt', "Kurganlara dokunanın baltası kırılır."], ['e_golge_sovalye', "Kırıkkanat ruhları istiyor. Hepsini."]] },
      { n: 'Ruh Sürüsü', a: 'buzul', p: 'golge', t: 'survival', d: "Kurtarılan ruhlar seninle savaşmak için uyanıyor ama düşman da çoğalıyor. Sürü toplanana kadar dayan.",
        l: [['bozkurt', "Sürü, hazır olun! Biraz daha dayanın kardeşlerim!", 'shout'], ['anlatici', "Buz mavisi gözler karanlıkta birer birer yandı."]] },
      { n: 'Kırıkkanat', a: 'buzul', p: 'golge', b: 'b2_dusmus_savasci', d: "Ruhları kafese kapatan, bir zamanlar kahraman olan düşmüş savaşçı Kırıkkanat. Onu yen ve kafesleri aç.",
        l: [['b2_dusmus_savasci', "Ben de bir zamanlar senin gibiydim. Ruhlar beni hiç kurtarmadı."], ['bozkurt', "Çünkü sen onları hiç dinlemedin. Ben dinliyorum.", 'focus'], ['anlatici', "Bozkurt uludu; bozkırın bütün rüzgârı ona cevap verdi."], ['bozkurt', "Uluyun kardeşlerim, av başladı!", 'shout']] },
    ],
  },
  sirius: {
    t: 'Yörüngenin Kızı: Akademi Nöbeti', a: 'ussu',
    in: "Uyanış Akademisi'nin lideri olmak en güçlü olmak değildir; herkes uyurken uyanık kalmaktır. Sirius bunu bir gece, bir alarm çaldığında öğrendi.",
    out: "Öğrencilerim güvende. Ve artık korkunun da bir yörüngesi olduğunu biliyorum.",
    m: [
      { n: 'Gece Sınavı', a: 'ussu', p: 'robot', d: "Akademinin eğitim dronları kontrolden çıktı. Öğrencileri korurken dronları indir.",
        l: [['anlatici', "Akademinin yatakhaneleri karanlıktı; yalnızca eğitim salonunun ışıkları yanıp sönüyordu."], ['sirius', "Dronlar eğitim modunda olmalıydı... Biri kodları değiştirmiş.", 'focus'], ['m_drone', "Hedef: Akademi lideri."], ['sirius', "Zihnim berrak, odak tamam."]] },
      { n: 'Kayıp Öğrenciler', a: 'sehir', p: 'cete', d: "Akademiden üç öğrenci Kızıl Çete tarafından kaçırıldı. Liman deposunu bas ve onları geri getir.",
        l: [['sirius', "Kimse benim öğrencilerime dokunamaz.", 'angry'], ['e2_kizil_patron', "Güçlü çocuklar iyi para eder, öğretmen hanım."]] },
      { n: 'Zihin Fırtınası', a: 'kozmos', p: 'bosluk', t: 'multi', d: "Öğrencileri kaçırtan, zihinleri boşlukla zehirleyen bir kâhin var. Zihinsel boyuta gir ve onun ağını çöz.",
        l: [['e2_bosluk_kahini', "Boşluk, zihnin en sessiz köşesidir. Gel, dinlen."], ['sirius', "Kafamın içi uğulduyor... ama yörüngem sabit.", 'hurt']] },
      { n: 'Hiçlik Yıldızı', a: 'kozmos', p: 'bosluk', b: 'b_hiclik_yildizi', d: "Kâhinin efendisi Hiçlik Yıldızı akademinin bütün zihinlerini yutmak istiyor. Her şeyi yörüngene al ve ona fırlat.",
        l: [['anlatici', "Gökyüzünde ışığı emen bir yara açıldı."], ['b_hiclik_yildizi', "Küçük zihin... Seni de yutacağım."], ['sirius', "Akademi, beni izleyin! Bu dersi birlikte vereceğiz.", 'focus'], ['sirius', "Her şey yörüngeme girsin!", 'shout']] },
    ],
  },
  magma: {
    t: 'Kor Kırbaç: Volkan Kasabası', a: 'volkan',
    in: "Magma Kız'ın doğduğu kasaba bir volkanın eteğindeydi. Volkan uyanınca kasaba kaçtı; o ise ateşin içine yürüdü.",
    out: "Volkan uykuya döndü, kasabam güvende. Ateşim ise hâlâ sıcak.",
    m: [
      { n: 'Kor Kasabası', a: 'volkan', p: 'lav', d: "Kasabanın sokaklarına Kor Cüceler dolmuş. Halkı tahliye ederken onları geri püskürt.",
        l: [['anlatici', "Kasabanın çan kulesi kızıl bir ışıkla aydınlanıyordu."], ['magma', "Burası benim sokağım! Kimse burayı yakamaz, ben hariç!", 'smirk'], ['m_lav', "Hhhsss... Kızılkor uyanıyor..."]] },
      { n: 'Obsidyen Yolu', a: 'volkan', p: 'lav', t: 'multi', d: "Kalderaya giden yol obsidyen golemlerle kapalı. Kırbacınla yolu aç.",
        l: [['magma', "Ayak izlerim cam oluyor... iyi. Dönüş yolumu bulurum.", 'focus'], ['m_kristal', "Krrk!"]] },
      { n: 'Kızılkor', a: 'volkan', p: 'lav', b: 'b_lav_titan', d: "Volkanın kalbindeki lav titanı Kızılkor uyandı. Ateşi ateşle durdur.",
        l: [['b_lav_titan', "Küçük kıvılcım... Ateşimin kızı..."], ['magma', "Ben kimsenin kızı değilim. Ben bu kasabanın kızıyım!", 'angry'], ['anlatici', "Lav nehri ikiye ayrıldı; ortasında küçük bir alev duruyordu."], ['magma', "Volkan uyandı... ama benim tarafımda!", 'shout']] },
    ],
  },
  buzkiran: {
    t: 'Kutup Rüzgârı: Donmuş Sınır', a: 'buzul',
    in: "Buzkıran'ın güçleri ilk kez Donmuş Sınır'da uyandı. Oraya geri döndüğünde buzların arasında mor bir ışık parlıyordu.",
    out: "Buz yine buz, kristal yine kristal. Ve ben ilk kez hiç kaymadan durabildim!",
    m: [
      { n: 'Buz Pisti', a: 'buzul', p: 'robot', d: "Donmuş Sınır'da Demir Lejyon dronları ölçüm yapıyor. Buz pistini kur ve hepsini avla.",
        l: [['anlatici', "Kutup ışıkları gökyüzünde dalgalanırken buzun altından bir uğultu geldi."], ['buzkiran', "Hey, burası benim pistim! Bilet aldınız mı?", 'smile'], ['m_drone', "Soğuk hava ölçümü... anormal."]] },
      { n: 'Mor Işık', a: 'buzul', p: 'kristal', t: 'survival', d: "Buzun altından kristal yaratıklar çıkıyor. Kristal fırtınası dinene kadar dayan.",
        l: [['buzkiran', "Bunlar buz değil... kristal! Kayıyorlar ama benim kadar değil.", 'surprised'], ['m_kristal', "Krrrk!"]] },
      { n: 'Ametist Dev', a: 'buzul', p: 'kristal', b: 'b_kristal_dev', d: "Buzulun kalbindeki Ametist Dev, Donmuş Sınır'ı kristale çeviriyor. Ona mutlak sıfırı göster.",
        l: [['b_kristal_dev', "Buz kırılır. Kristal ebedidir."], ['buzkiran', "O zaman ebediyen donmaya hazır ol!", 'smirk'], ['anlatici', "Buzkıran'ın nefesi bile kristalleri çatlattı."], ['buzkiran', "Mutlak sıfır!", 'shout']] },
    ],
  },
  yanki: {
    t: 'Neon Çığlık: Yasaklı Frekans', a: 'sehir',
    in: "Yankı'nın sahnesi bir sokak köşesiydi. Bir gece şehrin bütün hoparlörleri aynı anda vızıldamaya başladı ve müziği boğdu.",
    out: "Şehir yeniden şarkı söylüyor. Bu sefer koro çok daha kalabalık!",
    m: [
      { n: 'Sokak Konseri', a: 'sehir', p: 'cete', d: "Konserini basan Kızıl Çete kabadayılarına ritmi öğret.",
        l: [['anlatici', "Köşedeki küçük sahnede ilk akor çalındı; sonra kapılar tekmelendi."], ['yanki', "Bilet almadan konsere girmek ayıp, biliyor musunuz?", 'smirk'], ['m2_cete_kabadayisi', "Sus da çal, müzisyen!"], ['yanki', "Tamam. ÇALIYORUM!", 'shout']] },
      { n: 'Yasaklı Frekans', a: 'lab', p: 'robot', d: "Hoparlörlere yayılan vızıltı bir laboratuvardan geliyor. Frekans vericilerini yok et.",
        l: [['yanki', "Bu ses müzik değil. Bir çağrı. Bir şeyi uyandırıyor.", 'focus'], ['m2_kivilcim_topcusu', "Yayın kesintisi yasaktır."]] },
      { n: 'Vızıltı Tüneli', a: 'harabe', p: 'bocek', t: 'multi', d: "Vızıltıyı takip ettiğinde şehrin altındaki tünellerde bir kovan buldun. Kovanın yankı odasına in.",
        l: [['yanki', "Binlerce kanat, tek bir ritim. Bu orkestrayı kim yönetiyor?", 'surprised'], ['m2_siskin_kese', "Bzzz-blop!"]] },
      { n: 'Vızırana', a: 'harabe', p: 'bocek', b: 'b2_kovan_imparatorice', d: "Kovan İmparatoriçesi Vızırana şehrin seslerini kendi kanat ritmine çeviriyor. Son notayı sen çal.",
        l: [['b2_kovan_imparatorice', "Şehir artık benim şarkımı söylüyor."], ['yanki', "Bu şarkı değil, gürültü. Sana gerçek müziği dinleteyim.", 'focus'], ['anlatici', "Tünelin duvarları Yankı'nın sesiyle titremeye başladı."], ['yanki', "Son nota en yüksek olanı!", 'shout']] },
    ],
  },
  vektor: {
    t: 'Neon Halat: Mahallenin Bekçisi', a: 'sehir',
    in: "Deniz için kahramanlık ders çıkışı başlayan bir yan işti. Ta ki bir mekanik ejder mahallesinin üstünde dolaşmaya başlayana kadar.",
    out: "Mahalle sağlam, ödev teslim, ejder hurda. Fena gün değildi!",
    m: [
      { n: 'Okul Atölyesi', a: 'sehir', p: 'cete', d: "Okul atölyesinden bileklik parçalarını çalmaya gelen çete üyelerini yakala.",
        l: [['anlatici', "Okul zili çoktan çalmıştı ama atölyenin ışığı hâlâ yanıyordu."], ['vektor', "Hey, o lehim makinesini yerine koy! Daha ödevimi bitirmedim.", 'smirk'], ['m2_cete_kabadayisi', "Bu çocuk da kim?"], ['vektor', "Halatlar hazır, ben de!", 'smile']] },
      { n: 'Çatılar Arasında', a: 'sehir', p: 'robot', d: "Demir Lejyon dronları çatılara gözetleme cihazları kuruyor. Çatıdan çatıya savrul ve hepsini indir.",
        l: [['vektor', "Çatılar benim oyun alanım. Dronlar, sıranızı bekleyin!", 'smile'], ['m_drone', "Hedef hızlı... hedef çok hızlı."]] },
      { n: 'Mahalle Nöbeti', a: 'sehir', p: 'robot', t: 'survival', d: "Gözetleme cihazları bir işaretti: mahalleye büyük bir saldırı geliyor. Komşular sığınağa ulaşana kadar dayan.",
        l: [['vektor', "Bakkal amca, teyzeler, herkes sığınağa! Kapıda ben varım.", 'focus'], ['e_komutan', "Bölge temizlenecek."]] },
      { n: 'Demirkanat', a: 'sehir', p: 'robot', b: 'b_mekanik_ejder', d: "Mekanik ejder Demirkanat mahallenin üstüne indi. Neon halatlarınla onu yere bağla.",
        l: [['anlatici', "Gökyüzünü bir gölge kapladı; kanat çırpışı arabaların alarmlarını çaldırdı."], ['b_mekanik_ejder', "GRRRAAAH!"], ['vektor', "Ejder mi? Gerçekten mi? Bugün matematik sınavım vardı!", 'surprised'], ['vektor', "Şimdi tam savrulma zamanı!", 'shout']] },
    ],
  },
  kaosbaz: {
    t: 'Zarın Efendisi: Göktaşı Gecesi', a: 'sehir',
    in: "Kaosbaz o gece sıradan bir sokak gösterisi yapıyordu. Gökten düşen taş, gösterinin en iyi kısmı oldu.",
    out: "Kahkahan gitti, zarlar bende kaldı. Bir dahaki gösteri bedava, söz!",
    m: [
      { n: 'Göktaşı Gecesi', a: 'sehir', p: 'kristal', d: "Göktaşının düştüğü meydanda kristal yaratıklar beliriyor. Gösterini yarıda kesmeden onları temizle.",
        l: [['anlatici', "Meydandaki seyirciler alkışlarken gökyüzünde yeşil bir çizgi belirdi."], ['kaosbaz', "Hanımlar beyler, şimdi gözlerinizin önünde... kristal canavarlar! Alkış!", 'smile'], ['m_kristal', "Krk!"], ['kaosbaz', "Zarlar atıldı, şanslı hissediyor musun?", 'smirk']] },
      { n: 'Şans Kumarhanesi', a: 'arena', p: 'cete', d: "Kızıl Çete göktaşı parçalarını yeraltı kumarhanesinde ödül olarak sunuyor. Masayı devir.",
        l: [['e2_kizil_patron', "Kasa her zaman kazanır, palyaço."], ['kaosbaz', "Kasa mı? Ben hem kasayı hem zarı hileli getirdim.", 'smirk']] },
      { n: 'Olasılık Labirenti', a: 'kapi', p: 'zaman', t: 'multi', d: "Göktaşının asıl sahibi bir boyut kapısının ardından sesleniyor. Kapıdaki labirentte olasılıklar sürekli değişiyor.",
        l: [['kaosbaz', "Burada her kapı başka bir sonuca açılıyor. Harika, tam bana göre!", 'smile'], ['m2_saat_nobetcisi', "Olasılık dışı varlık tespit edildi."]] },
      { n: 'Kahkahan', a: 'kapi', p: 'zaman', b: 'b2_boyut_soytari', d: "Göktaşını evrene fırlatan Kahkahan kaosunu geri istiyor. Soytarılar düellosu başlasın.",
        l: [['b2_boyut_soytari', "Benim şakamı çaldın, küçük sihirbaz! HAHAHA!"], ['kaosbaz', "Şaka değildi, hediyeydi. Hediye de geri alınmaz!", 'smirk'], ['anlatici', "Boyut kapısından konfeti ve yıldırım aynı anda yağmaya başladı."], ['kaosbaz', "Kaos partisi başlasın!", 'shout']] },
    ],
  },
  golge: {
    t: 'Karanlığın Kılıcı: Unutulmuş Dojo', a: 'tapinak',
    in: "Gölge Pençe'nin dojosu bir gecede yandı. Ustasının son sözü bir uyarıydı: 'Gölgeler sadık değildir. Sen ol.'",
    out: "Dojo yeniden açılacak. Bu sefer kapısı ışığa da açık.",
    m: [
      { n: 'Küllerin Arasında', a: 'tapinak', p: 'golge', d: "Yanmış dojonun küllerinde gölge sürüngenleri dolaşıyor. Ustanın kılıcını küllerin arasından çıkar.",
        l: [['anlatici', "Dojonun ahşap kirişleri hâlâ tütüyordu."], ['golge', "Usta... Kılıcın hâlâ sıcak.", 'hurt'], ['m_golge', "Sssss..."], ['golge', "Gölgeler benim yolum. Sizin değil.", 'angry']] },
      { n: 'Gölgeden Gölgeye', a: 'sehir', p: 'golge', d: "Suikastçılar ustanın diğer öğrencilerini avlıyor. Bir gölgeden ötekine ışınlanarak onlara yetiş.",
        l: [['golge', "Bir öğrenci daha... yetişmeliyim.", 'focus'], ['m2_golge_suikastci', "Son öğrenci sensin, Pençe."]] },
      { n: 'Kara Şövalyenin Sırrı', a: 'tapinak', p: 'golge', t: 'multi', d: "Dojoyu yakanların Karanmor'un şövalyeleri olduğu ortaya çıktı. Şövalye kampını iki aşamada bas.",
        l: [['e_golge_sovalye', "Ustan gölgeleri Karanmor'a vermeyi reddetti. Sen de reddedeceksin."], ['golge', "Evet. Ama ben reddetmekle yetinmem.", 'focus']] },
      { n: "Karanmor'un Gölgesi", a: 'tapinak', p: 'golge', b: 'b_golge_lordu', d: "Karanmor, ustanın öğrettiği gölge sanatını çalmak için seni bekliyor. Gölgelerin kime sadık olduğunu göster.",
        l: [['b_golge_lordu', "Gölgeler bana aittir, çocuk. Ustan bunu öğrenemedi."], ['golge', "Ustam bana bir şey öğretti: gölgeler sadık değildir. Ben olurum.", 'focus'], ['anlatici', "İki gölge birbirine karıştı; yalnızca altın gözler parlıyordu."], ['golge', "Gölge kılıcı, uyan!", 'shout']] },
    ],
  },
  demirgul: {
    t: 'Çelik Yumruk: Son Raunt', a: 'arena',
    in: "Demirgül'ü ringden indiren sakatlık bir kaza değildi. Rakibinin eldivenine gizlenmiş bir şok cihazıydı; arkasında da Kızıl Çete vardı.",
    out: "Hakem saydı, ben kalktım. Her zaman olduğu gibi.",
    m: [
      { n: 'Mahalle Salonu', a: 'arena', p: 'cete', d: "Mahalle salonunu haraca bağlamaya gelen çete kabadayılarını ringde karşıla.",
        l: [['anlatici', "Salonun kum torbaları hâlâ sallanıyordu; kapı tekmeyle açıldı."], ['demirgul', "Bu salonda çocuklar boks öğrenir. Siz de öğreneceksiniz.", 'angry'], ['m2_cete_kabadayisi', "Salon artık patronun, şampiyon!"], ['demirgul', "Eldivenleri bağla, raunt başlıyor!", 'shout']] },
      { n: 'Yeraltı Ringi', a: 'arena', p: 'cete', t: 'multi', d: "Şike düzenini yöneten yeraltı ringine gir. Hurda Mekanik'in hileli robot boksörlerini darmadağın et.",
        l: [['e2_hurda_mekanik', "Eldivenlerin benim tasarımımın kopyası, şampiyon."], ['demirgul', "Kopya mı? Benimkiler bir kere bile şike yapmadı.", 'smirk']] },
      { n: "Tufan'ın Kemeri", a: 'arena', p: 'cete', b: 'b2_firtina_devi', d: "Çetenin yenilmez şampiyonu Tufan şimşek dolu yumruklarıyla kemeri savunuyor. Son raunt.",
        l: [['b2_firtina_devi', "Bir kere düştün, şampiyon. Yine düşeceksin."], ['demirgul', "Düşmek ayıp değil. Kalkmamak ayıp.", 'focus'], ['anlatici', "Seyirciler sustu; yalnızca hidrolik pistonların sesi duyuluyordu."], ['demirgul', "Nakavt zamanı!", 'shout']] },
    ],
  },
  nisanci: {
    t: 'Son Devriye: Kirli Rozetler', a: 'sehir',
    in: "Kurşun rozetini, amirlerinin yolsuzluğunu ifşa ettiği gün teslim etti. Ama dosya kapanmamıştı; yolsuzluğun öbür ucunda bir savaş makinesi vardı.",
    out: "Dava kapandı. Rozet cebimde, kanun yerinde.",
    m: [
      { n: 'Eski Karakol', a: 'sehir', p: 'cete', d: "Terk edilmiş karakolda yolsuzluk kanıtları yakılmak üzere. Tetikçileri durdur ve dosyaları kurtar.",
        l: [['anlatici', "Karakolun bodrumunda bir varil dolusu dosya alev almak üzereydi."], ['nisanci', "Yirmi yıl bu binada çalıştım. Bugün son devriyem.", 'focus'], ['m2_cete_tetikcisi', "Komiser! Sen hâlâ yaşıyor musun?"], ['nisanci', "Şarjörler dolu, rozet cebimde."]] },
      { n: 'Silah Sevkiyatı', a: 'harabe', p: 'cete', d: "Dosyalar bir silah sevkiyatını gösteriyor. Limana giden konvoyu pusuya düşür.",
        l: [['nisanci', "Bu kasalarda polis mührü var. Kirli eller, kirli mühür.", 'angry'], ['m2_patlayici_kurye', "Kargo patlayıcı, dikkatli ol komiser!"]] },
      { n: 'Kızıl Patron', a: 'sehir', p: 'cete', t: 'multi', d: "Sevkiyatın alıcısı Kızıl Patron. Malikanesini iki kat boyunca temizle ve itirafını al.",
        l: [['e2_kizil_patron', "Amirlerin bana çalışıyordu, komiser. Sen de çalışabilirdin."], ['nisanci', "Ben kanun için çalışırım. Sen ise yakında hücrede olacaksın.", 'focus']] },
      { n: 'Demirkanat Sevkiyatı', a: 'ussu', p: 'robot', b: 'b_mekanik_ejder', d: "Satılan en büyük silah mekanik ejder Demirkanat. Tam çalıştırılmadan önce onu indir.",
        l: [['anlatici', "Hangarın kapıları açıldığında motorların sesi bir kükremeye dönüştü."], ['b_mekanik_ejder', "GRRRAAAH!"], ['nisanci', "Kanun geldi, kaçın.", 'smirk'], ['nisanci', "Mermi yağmuru!", 'shout']] },
    ],
  },
  rokko: {
    t: "Hurdalık Dehası: Öğütgeç'in Gölgesi", a: 'gemi',
    in: "Rokko kolunu bir uzay hurdalığında kaybetti. Kazanın bir adı vardı: Öğütgeç. Gemileri de kolları da aynı iştahla öğüten makine.",
    out: "Öğütgeç artık hurda. Ve biliyor musunuz? Ondan çok güzel bir yedek parça çıktı.",
    m: [
      { n: 'Hurdalık Gecesi', a: 'gemi', p: 'cete', d: "Doğduğun uzay hurdalığına çapulcular dadanmış. Taretlerini kur ve yuvanı koru.",
        l: [['anlatici', "Hurdalığın dev vinçleri yıldızların altında sessizce sallanıyordu."], ['rokko', "Burası benim evim. Her vidasını tanırım.", 'focus'], ['m2_cete_kabadayisi', "Hurdalar artık çetenin malı!"], ['rokko', "Taretler kuruldu, dronelar havada!", 'smile']] },
      { n: 'Parça Avı', a: 'gemi', p: 'robot', d: "Yeni kol topun için gereken çekirdek Demir Lejyon'un hurda nakliyesinde. Nakliyeyi soy.",
        l: [['rokko', "O çekirdek bana lazım. Sizin cebinizde israf oluyor.", 'smirk'], ['m2_tamir_dronu', "Bip! Yetkisiz kişi tamir edilemez."]] },
      { n: 'Eski Yaralar', a: 'gemi', p: 'robot', t: 'survival', d: "Öğütgeç'in yaklaştığını gösteren sinyaller geliyor. Gemi kalkana kadar hurdalığı savun.",
        l: [['rokko', "Bu uğultu... Kolumu aldığı gece de böyle uğulduyordu.", 'hurt'], ['anlatici', "Hurdalığın ufkunda metal bir çene açıldı."]] },
      { n: 'Öğütgeç', a: 'gemi', p: 'robot', b: 'b2_dunya_yiyen', d: "Öğütgeç yeniden hurdalıkta. Bu sefer Rokko hazırlıklı: bütün makineler, saldırın!",
        l: [['b2_dunya_yiyen', "Hammadde tespit edildi. Öğütme başlıyor."], ['rokko', "Sen beni bir kere öğüttün. Bu sefer ben seni söküyorum!", 'angry'], ['anlatici', "Rokko'nun etrafında kırk taret aynı anda döndü."], ['rokko', "Bütün makineler, saldırın!", 'shout']] },
    ],
  },
  nova: {
    t: 'Tayfanın Kaptanı: En Büyük Ödül', a: 'gemi',
    in: "Yıldızkurdu'nun tayfası bir ödül ilanıyla kuruldu: galaksinin en tehlikeli kovanının kraliçesi. O ödül hâlâ toplanmadı.",
    out: "Ödül toplandı, tayfa doydu. Sözümü tuttum, her zamanki gibi.",
    m: [
      { n: 'Ödül İlanı', a: 'gemi', p: 'bocek', d: "Gemiye sızan kovan yavruları ilk ipucunu taşıyor. Güverteyi temizle.",
        l: [['anlatici', "Geminin kargo bölümünden tırmalama sesleri geliyordu."], ['nova', "Kafama konan ödül epey yüksek. Ama benim koyduğum ödül daha yüksek.", 'smirk'], ['m_bocek', "Kkkrr!"], ['nova', "Tayfa, rotayı çizin!"]] },
      { n: 'Kaçakçı Limanı', a: 'uzay', p: 'cete', d: "Kovanın yerini bilen tek kişi bir kaçakçı limanında. Çete muhafızlarını aş.",
        l: [['e2_hurda_mekanik', "Bilgi ucuz değil, kaptan."], ['nova', "Zincirim de ucuz değil.", 'focus']] },
      { n: 'Kovan Gezegeni', a: 'gezegen', p: 'bocek', t: 'multi', d: "Yabancı gezegenin yüzeyinde kovan tünelleri var. İki kat derinlere in.",
        l: [['nova', "Toprak kıpırdıyor... Herkes zırhını kontrol etsin.", 'focus'], ['m2_asit_tukuren', "Pfft!"]] },
      { n: 'Kovan Ana', a: 'gezegen', p: 'bocek', b: 'b_bocek_kralice', d: "Ödül ilanındaki kraliçe Kovan Ana karşında. Kurt avlanıyor.",
        l: [['b_bocek_kralice', "Avcı... sen de yavrularıma yem olacaksın."], ['nova', "Söz verdiğim hiçbir işi yarım bırakmam.", 'focus'], ['anlatici', "Disk kalkan havada döndü ve zincir yıldızların ışığında parladı."], ['nova', "Kurt avlanıyor!", 'shout']] },
    ],
  },
  tilki: {
    t: 'Yanılsamaların Hırsızı: Yıldız Haritası', a: 'zaman',
    in: "Mavi Tilki'nin çaldığı en ünlü şey Vulpara sarayının yıldız haritasıydı. Henüz çalmadığı tek şey haritanın gösterdiği yerdi: Zaman Tapınağı.",
    out: "Harita bende, hazine bende. Bekçiler mi? Hâlâ hangimin gerçek olduğunu tartışıyorlar.",
    m: [
      { n: 'Saray Soygunu', a: 'ussu', p: 'robot', d: "Vulpara sarayının güvenlik robotları yıldız haritasını koruyor. Yanılsamalarınla onları şaşırt ve haritayı al.",
        l: [['anlatici', "Sarayın lazer ağları bir anda üç farklı hırsız gördü."], ['tilki', "Hangisi gerçek ben? Tahmin et.", 'smirk'], ['m2_kalkan_birimi', "Davetsiz misafir. Sayı: üç... dört... hata."], ['tilki', "Cebinde ne var bakalım?", 'smile']] },
      { n: 'Kumların Bekçileri', a: 'tapinak', p: 'zaman', d: "Haritanın gösterdiği tapınağın kapısında Kum Muhafızları nöbette. Kapıyı aç.",
        l: [['tilki', "Kum saati mi? Ben zamanı değil, anahtarı çalarım.", 'smirk'], ['m2_kum_okcusu', "Zamanın kapısı kapalı, hırsız."]] },
      { n: 'Dönen Koridorlar', a: 'zaman', p: 'zaman', t: 'multi', d: "Tapınağın içinde koridorlar zamanla dönüyor. İkizlerini doğru yollara gönder.",
        l: [['tilki', "Bir ikiz sağa, bir ikiz sola, ben ortadan. Klasik.", 'smirk'], ['e2_cag_sovalyesi', "Geçmiş, gelecek ve şimdi seni yakalayacak."]] },
      { n: 'Devran', a: 'zaman', p: 'zaman', b: 'b_zaman_bekcisi', d: "Tapınağın bekçisi Devran hazineyi zamanın içine kilitlemiş. Onu kandırmak için bütün ikizlerin gerekecek.",
        l: [['b_zaman_bekcisi', "Zamanı kandıramazsın, tilki."], ['tilki', "Zamanı değil, seni kandıracağım.", 'smirk'], ['anlatici', "Tapınağın kadranında yüzlerce mavi tilki belirdi."], ['tilki', "Hepimiz birden!", 'shout']] },
    ],
  },
  kokbek: {
    t: "Yaşayan Kristal: Lithar'ın Son Şarkısı", a: 'kristalg',
    in: "Lithar ayının kristalleri bir zamanlar şarkı söylerdi. Prizmora geldiğinde şarkı sustu; geriye yalnızca Kökbek kaldı.",
    out: "Lithar... şarkı söylüyor. Kökbek... mutlu.",
    m: [
      { n: 'Kırık Ay', a: 'kristalg', p: 'kristal', d: "Lithar'ın kalıntılarında kristal parçaları canlanıp saldırıyor. Halkının taşlarını koru.",
        l: [['anlatici', "Kırık ayın yüzeyinde mor parçalar havada asılı duruyordu."], ['kokbek', "Lithar... Kökbek döndü.", 'hurt'], ['m_kristal', "Krrk!"], ['kokbek', "Kristaller büyüsün."]] },
      { n: 'Kristal Surlar', a: 'kristalg', p: 'bosluk', t: 'survival', d: "Boşluk ruhları Lithar'ın son tohum kristalini yutmak istiyor. Surları yükselt ve tohumu koru.",
        l: [['kokbek', "Tohum küçük. Kökbek büyük. Kökbek korur.", 'focus'], ['m2_bosluk_ruhu', "Hiçlik... aç..."]] },
      { n: 'Prizmanın İzi', a: 'kristalg', p: 'kristal', t: 'multi', d: "Prizmora'nın bıraktığı yansıma tuzakları seni ejderin inine götürüyor.",
        l: [['kokbek', "Bu ışık... Lithar'ı kıran ışık.", 'angry'], ['e2_bosluk_kahini', "Ejder seni de kıracak, taş dev."]] },
      { n: 'Prizmora', a: 'kristalg', p: 'kristal', b: 'b2_kristal_ejder', d: "Lithar'ı paramparça eden kristal ejder Prizmora karşında. Dağlar yükselsin.",
        l: [['b2_kristal_ejder', "Son taş da kırılacak."], ['kokbek', "Kökbek... kırılmaz.", 'focus'], ['anlatici', "Yerden mor kristaller yükseldi; Lithar'ın sesi onlarla birlikte geri geldi."], ['kokbek', "Dağlar yükselsin!", 'shout']] },
    ],
  },
  akis: {
    t: 'Dalgaların Bilgesi: Kaynayan Okyanus', a: 'volkan',
    in: "Profesör Akış'ın deneyi okyanus akıntılarını anlamak içindi. Şimdi okyanus kaynıyor ve akıntılar ondan yardım istiyor.",
    out: "Deney başarılı: okyanus soğudu, aile güvende. Not defterime yazıyorum.",
    m: [
      { n: 'Laboratuvarda Sızıntı', a: 'lab', p: 'robot', d: "Akış'ın okyanus laboratuvarında basınç sistemleri sabote edildi. Sabotajcı robotları durdur.",
        l: [['anlatici', "Basınç göstergeleri kırmızıya döndü ve tavandan su damlamaya başladı."], ['akis', "Bilimsel olarak, burada olmamanız gerekiyor.", 'focus'], ['m2_tamir_dronu', "Bip. Basınç kritik."], ['akis', "Akışa bırakın."]] },
      { n: 'Buhar Adaları', a: 'volkan', p: 'lav', d: "Okyanusun ortasında yeni volkan adaları yükseliyor. Kor Cüceleri dalgalarla söndür.",
        l: [['akis', "Su sıcaklığı doksan derece... Bu bir ada değil, bir ocak.", 'surprised'], ['m_lav', "Hsss!"]] },
      { n: 'Ailenin Kalkanı', a: 'volkan', p: 'lav', t: 'survival', d: "Kuantum Ailesi'nin gemisi bir buhar fırtınasına yakalandı. Su kalkanlarınla gemiyi koru.",
        l: [['akis', "Aile, kalkanın içine! Dalgayı ben tutuyorum.", 'shout'], ['anlatici', "Buhar bulutları gemiyi yutmaya çalışırken dalgalar bir duvar gibi yükseldi."]] },
      { n: "Kızılkor'un Kalbi", a: 'volkan', p: 'lav', b: 'b_lav_titan', d: "Okyanusu kaynatan, deniz tabanından yükselen lav titanı Kızılkor. Okyanus seninle.",
        l: [['b_lav_titan', "Su... buharlaş..."], ['akis', "Bilim der ki: yeterince su her ateşi söndürür.", 'smirk'], ['anlatici', "Okyanus geri çekildi, sonra bir dağ kadar yükseldi."], ['akis', "Dalgalar, yükselin!", 'shout']] },
    ],
  },
  isik: {
    t: 'Prizmanın Koruyucusu: Sönen Işıklar', a: 'ussu',
    in: "Dr. Ela Işık, ışığın her zaman bir yol bulduğuna inanır. Bir gece gökyüzündeki yıldızlar birer birer sönünce bu inanç sınandı.",
    out: "Yıldızlar yerinde. Işık her zaman yol bulur; bazen sadece biraz yardım ister.",
    m: [
      { n: 'Prizma Deneyi', a: 'lab', p: 'robot', d: "Işık Ana'nın prizma laboratuvarı bir karartma saldırısına uğradı. Prizmaları korurken saldırganları püskürt.",
        l: [['anlatici', "Laboratuvarın bütün lambaları aynı anda söndü."], ['isik', "Karartma kendiliğinden olmaz. Biri ışığı çalıyor.", 'focus'], ['m2_kivilcim_topcusu', "Işık kaynağı imha edilecek."], ['isik', "Karanlık bugün kazanmayacak."]] },
      { n: 'Gölge Çanları', a: 'sehir', p: 'golge', d: "Gölge rahipleri şehirde ışıkları söndüren çanlar kuruyor. Çanları kır.",
        l: [['m2_golge_rahibi', "Her çan bir ışığı yutar."], ['isik', "Her prizma da bin ışığı geri verir.", 'smile']] },
      { n: 'Yıldızsız Gece', a: 'kozmos', p: 'bosluk', t: 'multi', d: "Gökyüzündeki son yıldızların çevresinde boşluk ruhları toplanıyor. Yörüngeye çık ve yıldızları koru.",
        l: [['isik', "Gökkuşağı burada bile kırılır. Hazır olun.", 'focus'], ['m2_hiclik_sifacisi', "Işık acıtıyor..."]] },
      { n: 'Işık Yiyen', a: 'kozmos', p: 'bosluk', b: 'b_hiclik_yildizi', d: "Yıldızları yutan Hiçlik Yıldızı'nın kalbine ulaş. Bütün ışığı tek bir prizmadan geçir.",
        l: [['b_hiclik_yildizi', "Işık geçicidir. Karanlık kalıcıdır."], ['isik', "Işık geçici olabilir. Ama hep geri gelir.", 'focus'], ['anlatici', "Prizmalar Işık Ana'nın çevresinde bir taç gibi dizildi."], ['isik', "Gökkuşağı, kırıl ve parla!", 'shout']] },
    ],
  },
  kivilcim: {
    t: 'Şimşek Sörfçüsü: Yüksek Voltaj', a: 'sehir',
    in: "Arda'nın bedeni durmadan elektrik üretiyor. Ailesi bunu bir dert sanıyordu; Demir Han ise bir enerji santrali.",
    out: "Pil hâlâ dolu! Bundan sonra kimse beni prize takamayacak.",
    m: [
      { n: 'Kaykay Yarışı', a: 'sehir', p: 'robot', d: "Şehrin üstünde kaykay sürerken peşine takılan dronları atlat ve yok et.",
        l: [['anlatici', "Gökdelenlerin arasından mavi bir şimşek çizgisi geçti."], ['kivilcim', "Yarış mı istiyorsunuz? Kaykay şarjda, ben tam güçte!", 'smile'], ['m_drone', "Enerji imzası çok yüksek. Yakala."]] },
      { n: 'Enerji Hırsızları', a: 'lab', p: 'robot', t: 'multi', d: "Dronlar seni bir enerji toplama tesisine çekmeye çalışıyor. Tesisi içeriden kısa devre yap.",
        l: [['kivilcim', "Beni pil gibi kullanmayı mı planlıyorsunuz? Kısa devre zamanı!", 'angry'], ['e2_simsek_muhafizi', "Enerji kaynağı gözaltına alınacak."]] },
      { n: "Demir Han'ın Santrali", a: 'ussu', p: 'robot', b: 'b_robot_imparator', d: "Demir Han seni ana jeneratörüne bağlamak istiyor. Yüksek voltaj ona fazla gelecek.",
        l: [['b_robot_imparator', "Sen bir pilsin, çocuk. Ben ise prizim."], ['kivilcim', "Öyle mi? O zaman şok edici bir haberim var!", 'smirk'], ['anlatici', "Santralin bütün göstergeleri aynı anda patladı."], ['kivilcim', "Yüksek voltaj!", 'shout']] },
    ],
  },
  kale: {
    t: 'Manyetik Sur: Çelik Fırtına', a: 'ussu',
    in: "Defne güçlerini kontrol edemediği günlerde etrafındaki her metal ona yapışırdı. Şimdi her levha onun duvarı; ama bir ejder bütün metalleri kendine çekiyor.",
    out: "Levhalar yerinde, ailem güvende. Kale düşmedi.",
    m: [
      { n: 'Hurda Fırtınası', a: 'sehir', p: 'robot', d: "Şehirde metal parçalar havada uçuşuyor. Demir Er'lerin ortasında manyetik alanını sabitle.",
        l: [['anlatici', "Sokak lambaları eğildi, arabalar kendi kendine kaydı."], ['kale', "Bu çekim benim değil... Başka bir mıknatıs var.", 'focus'], ['m_robot', "Manyetik anomali."], ['kale', "Metal bana itaat eder."]] },
      { n: 'Levha Hırsızları', a: 'harabe', p: 'cete', d: "Çete, manyetik fırtınada düşen metal levhaları topluyor. Levhaları geri al.",
        l: [['kale', "Bunlar benim levhalarım. Her birinin bir adı var.", 'smirk'], ['m2_cete_kabadayisi', "Hurda, hurdacınındır!"]] },
      { n: 'Manyetik Kuyu', a: 'ussu', p: 'robot', t: 'survival', d: "Fırtınanın merkezinde Lejyon'un manyetik kuyusu açıldı. Kuyu kapanana kadar ayakta kal.",
        l: [['kale', "Çekim çok güçlü... Levhalarım dağılıyor!", 'hurt'], ['anlatici', "Kale gözlerini kapadı ve her levhanın titreşimini tek tek hissetti."]] },
      { n: "Demirkanat'ın Çekimi", a: 'ussu', p: 'robot', b: 'b_mekanik_ejder', d: "Kuyuyu besleyen mekanik ejder Demirkanat. Onun levhalarını da surunun parçası yap.",
        l: [['b_mekanik_ejder', "GRRRAAAH!"], ['kale', "Senin de levhaların var, ejder. Bakalım kime itaat edecekler.", 'focus'], ['anlatici', "Ejderin zırh levhaları bir bir sökülüp Kale'nin çevresinde dönmeye başladı."], ['kale', "Manyetik fırtına!", 'shout']] },
    ],
  },
  nebra: {
    t: 'Rünlerin Örücüsü: Sökülen Evren', a: 'kapi',
    in: "Nebra'nın evreni ilmek ilmek söküldü. Son rün çemberine sığındığında geride bir ipucu kaldı: söküm emrini veren Kadim Hükümdar'ın mührü.",
    out: "Evrenim henüz yeniden dokunmadı... ama artık iğne bende. Ve her ilmek bir umut.",
    m: [
      { n: 'Son Rün Çemberi', a: 'kapi', p: 'bosluk', d: "Nebra'nın sığındığı rün çemberini boşluk ruhları kemiriyor. Çemberi koru.",
        l: [['anlatici', "Rün çemberinin ışığı her saniye biraz daha zayıflıyordu."], ['nebra', "Rünler fısıldıyor... Çember dayanmıyor.", 'hurt'], ['m2_bosluk_ruhu', "İplik... çözülsün..."], ['nebra', "Gerçeklik bükülmeye hazır.", 'focus']] },
      { n: 'Dikiş Yerleri', a: 'tapinak', p: 'zaman', d: "Gerçekliğin dikiş yerleri zaman muhafızlarınca kesiliyor. Kesilen ilmekleri yeniden ör.",
        l: [['nebra', "Her kesik, bir dünyanın sonu demek.", 'focus'], ['e2_cag_sovalyesi', "Konsey'in emri: söküm devam edecek."]] },
      { n: 'Kayıp Evrenin Yankısı', a: 'kozmos', p: 'bosluk', t: 'survival', d: "Sökülen evreninden kalan yankılar beliriyor. Onları korurken boşluğun dalgalarına dayan.",
        l: [['nebra', "Bu ses annemin... Sadece bir yankı ama...", 'hurt'], ['anlatici', "Yankılar rün ışığında bir an için yüz buldu."]] },
      { n: 'Mührün Bekçisi', a: 'kapi', p: 'zaman', t: 'multi', b: 'b_zaman_bekcisi', d: "Söküm mührünü taşıyan Devran'ı yen ve Hükümdar'ın kapısının anahtarını al.",
        l: [['b_zaman_bekcisi', "Senin evreninin zamanı doldu, örücü."], ['nebra', "Zaman dolmaz. Yeniden örülür.", 'focus']] },
      { n: 'Kadim Hükümdar', a: 'karadelik', p: 'bosluk', b: 'b2_kadim_hukumdar', d: "Evrenleri söken Kadim Hükümdar'ın tahtı kara deliğin ufkunda. Rün çemberini aç ve gerçekliği yeniden yaz.",
        l: [['b2_kadim_hukumdar', "Bir evren sökülür, bir başkası dokunur. Bu benim tezgâhım."], ['nebra', "Tezgâh senin olabilir. Ama iplik benim.", 'angry'], ['anlatici', "Nebra'nın çevresinde yüzlerce rün aynı anda yandı."], ['nebra', "Gerçekliği yeniden yazıyorum!", 'shout']] },
    ],
  },
  vektor99: {
    t: 'Neon Yarınlar: Zaman Kırığı', a: 'harabe',
    in: "2099'un Vektör'ü bir zaman kırığından geçip geçmişe düştü. Kırığı açan şey hâlâ peşindeydi: zaman çizgilerini yutan Çağyutan.",
    out: "Gelecek yeniden yazıldı. Belki benimki bu kez daha iyi biter.",
    m: [
      { n: 'Zaman Kırığı', a: 'harabe', p: 'zaman', d: "Vektör 2099'un düştüğü yerde zaman muhafızları kırığı kapatmaya çalışıyor; onu da içinde bırakarak.",
        l: [['anlatici', "Gökyüzünde neon renkli bir yara açıldı ve içinden bir siborg düştü."], ['vektor99', "2099 protokolü devrede. Ama tarih yanlış... Burası benim geçmişim.", 'surprised'], ['m_zaman', "Zaman ihlali. Düzeltilecek."], ['vektor99', "Gelecekten selamlar."]] },
      { n: 'Neon Gökdelenler', a: 'sehir', p: 'robot', d: "Geleceğin teknolojisi bu çağın Demir Lejyon'una sızmış. Siborg sinyallerinin kaynağını bul.",
        l: [['vektor99', "Bu kodlar 2099'dan. Biri benim zamanımdan sızıntı yapıyor.", 'focus'], ['m2_kivilcim_topcusu', "Hedef: zamansız varlık."]] },
      { n: 'Genç Hâlim', a: 'sehir', p: 'zaman', r: ['vektor'], d: "Çağyutan'ın yanılsaması genç Vektör'ü sana karşı çeviriyor. Kendinle dövüş ama kendini kaybetme.",
        l: [['vektor', "Sen... ben misin? Bu kolun neyin nesi?", 'surprised'], ['vektor99', "Uzun hikâye, evlat. Önce bu yanılsamadan uyan!", 'focus']] },
      { n: 'Çağyutan', a: 'kapi', p: 'zaman', b: 'b2_zaman_yilani', d: "Zaman çizgilerini yutan yılan Çağyutan kendi kuyruğunu ısırarak 2099'u silmek üzere. Hologram fırtınasını başlat.",
        l: [['b2_zaman_yilani', "Her gelecek benim yemeğim."], ['vektor99', "Bu gelecek zehirli. Çiğne bakalım.", 'smirk'], ['anlatici', "Hologram pelerin açıldı; bir anda yüz Vektör gökyüzünü doldurdu."], ['vektor99', "Gelecek şimdi!", 'shout']] },
    ],
  },
  samuray: {
    t: 'Kor Kılıcın Sahipsizi: Lav Yemini', a: 'volkan',
    in: "Kızıl Ronin'in efendisi bir ihanet gecesi düştü. Ronin kılıcını dağın kalbinde yeniden dövdü; ama ihaneti yapanın kanatları hâlâ gökyüzündeydi.",
    out: "Efendimin onuru temizlendi. Kılıç kınına döner.",
    m: [
      { n: 'Sahipsiz Kale', a: 'tapinak', p: 'golge', d: "Efendinin yıkık kalesinde gölge şövalyeleri nöbet tutuyor. Kalenin avlusunu temizle.",
        l: [['anlatici', "Kalenin kiraz ağaçları kurumuştu; avluda yalnızca rüzgâr dolaşıyordu."], ['samuray', "Bu avluda yemin etmiştim. Şimdi sessiz.", 'focus'], ['e_golge_sovalye', "Efendinin kılıcı artık bizim."], ['samuray', "Kılıcım onurumdur."]] },
      { n: 'Lav Gölü', a: 'volkan', p: 'lav', d: "Kor katanayı yeniden dövdüğün lav gölünde dağın ruhları uyanıyor. Sınavlarından geç.",
        l: [['samuray', "Dağ kılıcımı bir kez kabul etti. Bir kez daha edecek.", 'focus'], ['m_lav', "Hsss... Ronin..."]] },
      { n: 'Kanatların Gölgesi', a: 'tapinak', p: 'golge', t: 'multi', d: "İhaneti yapanın izleri gölge tarikatına çıkıyor. Tarikatın iki katlı sığınağını bas.",
        l: [['e2_tarikat_basrahibi', "Efendin Kırıkkanat'a güvenmişti. Hatası buydu."], ['samuray', "Hata değil. Onur. Sen anlayamazsın.", 'angry']] },
      { n: 'İhanetin Kanatları', a: 'tapinak', p: 'golge', b: 'b2_dusmus_savasci', d: "Efendisini arkadan vuran düşmüş savaşçı Kırıkkanat. Kızıl alev, tek darbe.",
        l: [['b2_dusmus_savasci', "Onur mu? Onur kanatlarımı kırdı, Ronin."], ['samuray', "Kanatlarını kıran onur değil. Senin ihanetin.", 'focus'], ['anlatici', "Kor katana kınından çıktığında havada kızıl bir iz kaldı."], ['samuray', "Kızıl alev, tek darbe!", 'shout']] },
    ],
  },
  zerath: {
    t: 'Hiçliğin Fatihi: Sınırın Ötesi', a: 'karadelik',
    in: "Zerath ölü bir yıldızın çekirdeğinde doğdu ve hiçbir zaman bir sınır bulamadı. Konsey'den ayrıldığı gün, sınırını bulmak için en büyük rakiplerine meydan okumaya karar verdi.",
    out: "Sınırımı buldum. Ve onu aştım. Artık kime bağlı olduğumu biliyorum: kendi sözüme.",
    m: [
      { n: 'Ölü Yıldız', a: 'volkan', p: 'lav', d: "Zerath'ın doğduğu ölü yıldızın kalıntısında lav yaratıkları kaynıyor. Doğduğun yeri fethet.",
        l: [['anlatici', "Ölü yıldızın kabuğu altında hâlâ kızıl bir kalp atıyordu."], ['zerath', "Burası beni doğurdu. Şimdi beni tanıyacak.", 'focus'], ['m_lav', "Hsss... titan..."], ['zerath', "Diz çökün."]] },
      { n: "Konsey'in Av Köpekleri", a: 'savas', p: 'robot', d: "Konsey'den ayrılmanın bedelini ödetmek isteyen Demir Lejyon birlikleri peşinde. Savaş alanında onları ez.",
        l: [['e2_demir_yargic', "Hain titan. Konsey kararını verdi."], ['zerath', "Konsey mi? Konsey benim gölgemdi.", 'angry']] },
      { n: 'Eski Yoldaşlar', a: 'karadelik', p: 'bosluk', r: ['kraliceh', 'valtor'], d: "Kraliçe Hiç ve Kronos Valtor eski yoldaşlarını geri döndürmek için yolunu kesiyor.",
        l: [['kraliceh', "Bize dön, Zerath. Boşluk seni özledi."], ['valtor', "Geleceğini gördüm. Döneceksin."], ['zerath', "Gördüğün gelecek eskidi, saatçi.", 'smirk']] },
      { n: 'Yerçekimi Kuyusu', a: 'karadelik', p: 'bosluk', t: 'survival', d: "Hiçlik kılıcının gücünü sınamak için bir kara delik kuyusunda dayan. Ağırlığın her saniye artıyor.",
        l: [['zerath', "Daha ağır... daha ağır! Sınırım burada mı?", 'shout'], ['anlatici', "Kara deliğin ufkunda ışık bile yavaşladı; Zerath yavaşlamadı."]] },
      { n: 'Prizmora', a: 'kristalg', p: 'kristal', b: 'b2_kristal_ejder', d: "Konsey'in kristal ejderi Prizmora, Zerath'ı ezmek için gönderildi. Sınırın burada; ya da hiç.",
        l: [['b2_kristal_ejder', "Konsey'in kılıcı kırılacak."], ['zerath', "Ben kimsenin kılıcı değilim. Ben kılıcın ta kendisiyim.", 'focus'], ['anlatici', "Yerçekimi büküldü; ejderin kristal kanatları yere çivilendi."], ['zerath', "Hiçlik sizi yutsun!", 'shout']] },
    ],
  },
  valtor: {
    t: 'Saatlerin Tiranı: Son Kum Tanesi', a: 'zaman',
    in: "Valtor bir zamanlar kayıp bir uygarlığın saat ustasıydı. Uygarlığı yıkıldığında kum saatinin son tanesini yuttu; bekçisi Devran ise onu hiç affetmedi.",
    out: "Bu anı tekrar tekrar yaşayacağım. Ve her seferinde kazanacağım.",
    m: [
      { n: 'Kayıp Saat Kulesi', a: 'zaman', p: 'zaman', d: "Valtor'un uygarlığının saat kulesinde muhafızlar zamanı geri sarıyor. Kuleye çık.",
        l: [['anlatici', "Kulenin dişlileri bin yıldır ilk kez geriye döndü."], ['valtor', "Bu dişlileri ben döktüm. Sesleri hâlâ aynı.", 'focus'], ['m2_saat_nobetcisi', "Usta Valtor. Yasaklı varlık."], ['valtor', "Zaman doldu. Sizin için."]] },
      { n: 'Gelecekten Gelen', a: 'harabe', p: 'zaman', r: ['vektor99'], d: "Geleceği bilen Valtor'un bilmediği bir şey var: 2099'dan gelen Vektör. Onu yen ve gelecekten haber al.",
        l: [['vektor99', "2099'da adın tarih kitaplarında, tiran. Hem de hiç iyi bir şekilde değil."], ['valtor', "Tarih kitaplarını ben yazarım.", 'smirk']] },
      { n: 'Kum Fırtınası', a: 'zaman', p: 'zaman', t: 'survival', d: "Uygarlığın kumları fırtına olup kalkıyor. Saat-halende biriken anlarla fırtınaya dayan.",
        l: [['valtor', "Her saniye benim. Her saniye!", 'angry'], ['anlatici', "Kum taneleri havada asılı kaldı; Valtor'un çevresinde zaman nefesini tuttu."]] },
      { n: 'Çağ Şövalyeleri', a: 'tapinak', p: 'zaman', t: 'multi', d: "Devran'ın çağ şövalyeleri tapınağın çağlarına dağılmış. Her çağda birini düşür.",
        l: [['e2_cag_sovalyesi', "Ustamız Devran seni bekliyor, hırsız."], ['valtor', "Ben hırsız değilim. Ben mirasçıyım.", 'focus']] },
      { n: 'Devran', a: 'zaman', p: 'zaman', b: 'b_zaman_bekcisi', d: "Uygarlığın son bekçisi Devran, kum tanesini geri almak için Valtor'un kalbine uzanıyor. Zamanı durdur.",
        l: [['b_zaman_bekcisi', "O tane uygarlığımın kalbiydi."], ['valtor', "Uygarlığın öldü. Kalbi artık bende atıyor.", 'angry'], ['anlatici', "Bronz saat-hale durdu; dünyanın bütün saatleri onunla birlikte durdu."], ['valtor', "Zaman, dur!", 'shout']] },
    ],
  },
  kraliceh: {
    t: 'Boşluğun Hükümdarı: Taç ve Uçurum', a: 'karadelik',
    in: "Kraliçe Hiç'in krallığı bir gece boşluğa düştü. Halkı kayboldu, tahtı kaldı. Ve boşluğun dibinde, krallığı yutan devasa bir varlık uyudu.",
    out: "Boşluk benim. Krallığım benim. Ve sessizlik... ne güzel.",
    m: [
      { n: 'Kenardaki Taht', a: 'karadelik', p: 'bosluk', d: "Kraliçe'nin galaksinin kenarındaki tahtını boşluk ruhları kuşatmış. Tahtını geri al.",
        l: [['anlatici', "Taht, ışığın bittiği yerde, bir uçurumun kıyısında duruyordu."], ['kraliceh', "Hiçliğe hoş geldiniz. Tahtımdan kalkın.", 'angry'], ['m2_bosluk_ruhu', "Kraliçe... boşluk seni de istiyor."], ['kraliceh', "Boşluk bana hizmet eder."]] },
      { n: 'Batan Saray', a: 'kozmos', p: 'golge', d: "Batan sarayın kalıntılarında gölge tarikatı saray hazinesini yağmalıyor.",
        l: [['kraliceh', "Tacımın taşlarına dokunan, avucumdaki deliğe düşer.", 'smirk'], ['e_buyucu', "Hazine artık Konsey'in, kraliçe."]] },
      { n: 'Titanın Fısıltısı', a: 'karadelik', p: 'bosluk', t: 'survival', d: "Boşluktaki dev uyanmak üzere; fısıltısı ruhları çağırıyor. Fısıltı susana kadar dayan.",
        l: [['kraliceh', "Bu ses... krallığımı yutarken de böyle fısıldıyordu.", 'hurt'], ['anlatici', "Boşluk bir kalp gibi atmaya başladı."]] },
      { n: 'Eski Müttefik', a: 'kozmos', p: 'bosluk', r: ['zerath'], d: "Zerath, Konsey'den ayrılırken boşluğun sırrını da yanında götürdü. Onu durdur ve sırrı geri al.",
        l: [['zerath', "Kraliçe. Seninle savaşmak istemem."], ['kraliceh', "İstemek mi? Ben emrederim.", 'angry']] },
      { n: 'Hiçdev', a: 'karadelik', p: 'bosluk', b: 'b2_bosluk_titani', d: "Krallığı yutan boşluk titanı Hiçdev uyandı. Onu ehlileştir ya da onunla birlikte yok ol.",
        l: [['b2_bosluk_titani', "HİÇ... HER ŞEY... HİÇ..."], ['kraliceh', "Sen benim krallığımı yuttun. Şimdi benim tahtım olacaksın.", 'focus'], ['anlatici', "Kraliçenin avuçlarındaki küçük kara delikler bir taç gibi parladı."], ['kraliceh', "Kara delik, uyan!", 'shout']] },
    ],
  },
  omnar: {
    t: 'Yıldızların Bahçıvanı: Kuruyan Tarlalar', a: 'kozmos',
    in: "Omnar milyonlarca yıl uyudu; yıldız tarlaları onun nefesiyle büyüdü. Uyandığında tarlalar kuruyordu ve her kurumuş yıldızın üstünde Konsey'in mührü vardı.",
    out: "Bahçem yine çiçek açtı. Tohumlar toprağa, yıldızlar göğe.",
    m: [
      { n: 'Uyanış', a: 'kozmos', p: 'bosluk', d: "Omnar'ın uyuduğu nebulada boşluk ruhları tohum yıldızları yiyor. Uyan ve bahçeni koru.",
        l: [['anlatici', "Nebulanın kalbinde bir dağ kadar büyük bir göz açıldı."], ['omnar', "Kadim olan uyandı.", 'focus'], ['m2_hiclik_sifacisi', "Dev uyandı! Kaçın!"], ['omnar', "Kaçmayın. Sadece bahçemden çıkın."]] },
      { n: 'Kuruyan Tarla', a: 'gezegen', p: 'bocek', d: "Yabancı bir gezegendeki yıldız tarlasını kovan sürüleri yiyip bitiriyor.",
        l: [['omnar', "Bu tohumlar bin yıl sonra güneş olacaktı.", 'hurt'], ['m2_igne_ari', "Bzzz!"]] },
      { n: 'Tohum Hırsızları', a: 'gemi', p: 'robot', t: 'multi', d: "Demir Lejyon'un yük gemileri çalınan yıldız tohumlarını taşıyor. Gemiye çık ve tohumları geri al.",
        l: [['e2_demir_yargic', "Tohumlar Konsey'in yakıtı olacak."], ['omnar', "Yakıt mı? Bir güneşi yakıt mı sandınız?", 'angry']] },
      { n: 'Sönen Bahçe', a: 'kozmos', p: 'bosluk', b: 'b_hiclik_yildizi', d: "Kurumuş yıldızların toplandığı yerde Hiçlik Yıldızı ışıkları emiyor. Onu söndür.",
        l: [['b_hiclik_yildizi', "Bahçıvan... yıldızlarının tadı güzeldi."], ['omnar', "Bir yıldız söndü. Bir başkası doğacak.", 'focus']] },
      { n: 'Kadim Hükümdar', a: 'karadelik', p: 'bosluk', b: 'b2_kadim_hukumdar', d: "Tarlaları kurutma emrini veren Kadim Hükümdar karşında. Süpernova zamanı.",
        l: [['b2_kadim_hukumdar', "Yıldızlar ordumun yakıtıdır, ihtiyar dev."], ['omnar', "Yıldızlar kimsenin değildir. Ben sadece onları ekerim.", 'focus'], ['anlatici', "Omnar'ın göğsündeki nebula bir güneş gibi parlamaya başladı."], ['omnar', "Süpernova!", 'shout']] },
    ],
  },
  aeon: {
    t: 'İlk ve Son Satır: Bedenin Seçimi', a: 'kozmos',
    in: "Aeon Sıfır hiçbir zaman bir bedene ihtiyaç duymadı. Ama çoklu evren parçalandığında, kırıkları ancak dokunarak onarabileceğini anladı.",
    out: "Denklem tamamlandı. Beden geçici, satırlar kalıcı.",
    m: [
      { n: 'İlk Adım', a: 'kozmos', p: 'bosluk', d: "Aeon'un ışıktan bedenini ilk kez denediği kozmik bölgede boşluk ruhları onu söndürmeye çalışıyor.",
        l: [['anlatici', "Saf ışık ilk kez bir ayak izi bıraktı."], ['aeon', "Ağırlık... Sıcaklık... Beden böyle bir şeymiş.", 'surprised'], ['m2_bosluk_ruhu', "Işık... yut..."], ['aeon', "Gerçeklik yeniden yazılıyor."]] },
      { n: 'Kırık Satırlar', a: 'kapi', p: 'zaman', d: "Gerçekliğin satırları zaman muhafızlarınca bozuluyor. Hataları düzelt.",
        l: [['aeon', "Bu satırda bir hata var. Ve bu hata silah taşıyor.", 'focus'], ['e2_cag_sovalyesi', "Bu satırları sen yazmadın, ışık."]] },
      { n: 'Prizmanın Kalbi', a: 'kristalg', p: 'kristal', t: 'survival', d: "Aeon'un gücünü odaklayan prizma bir kristal fırtınasının ortasında. Prizma dolana kadar dayan.",
        l: [['aeon', "Işığım titriyor... Beden yoruluyor. İlginç.", 'hurt'], ['anlatici', "Prizma her ışını bir dünyanın rengine böldü."]] },
      { n: 'Sönen Yıldız', a: 'kozmos', p: 'bosluk', t: 'multi', b: 'b_hiclik_yildizi', d: "Hiçlik Yıldızı çoklu evrenin ışığını emiyor. Önce muhafızlarını, sonra kendisini sil.",
        l: [['b_hiclik_yildizi', "Saf ışık... en lezzetlisi."], ['aeon', "Sen bir hatasın. Düzeltileceksin.", 'focus']] },
      { n: 'Sıfır Noktası', a: 'karadelik', p: 'bosluk', b: 'b2_bosluk_titani', d: "Çoklu evrenin kırığından taşan boşluk titanı Hiçdev her satırı silmek üzere. Her şey sıfırdan başlasın.",
        l: [['b2_bosluk_titani', "HİÇ..."], ['aeon', "Hiç bir sayıdır. Ben ondan önce geldim.", 'focus'], ['anlatici', "Aeon'un bedeni ilk kez bir şeyi korumak için parladı."], ['aeon', "Her şey sıfırdan başlasın!", 'shout']] },
    ],
  },
  yildizk: {
    t: 'Takımyıldızların Hükümdarı: Düşen Yıldız', a: 'kozmos',
    in: "Yıldız Kraliçesi'nin kümesi bir gecede karardı. Düşen yıldızın kalbini göğsüne yerleştirdiğinde yemin etti: halkını bulana dek dinlenmeyecek.",
    out: "Halkım yolda. Yıldızlar yeniden parlıyor ve tacım yerinde.",
    m: [
      { n: 'Kararan Küme', a: 'kozmos', p: 'bosluk', d: "Yıldız kümesinin kalıntılarında boşluk ruhları kayıp halkın izlerini siliyor.",
        l: [['anlatici', "Bir zamanlar bin yıldızın parladığı yerde yalnızca küller süzülüyordu."], ['yildizk', "Yıldızlar yolumu aydınlatıyor... sönmüş olsalar bile.", 'focus'], ['m2_bosluk_ruhu', "Kraliçe... yalnız..."], ['yildizk', "Kozmik güç yumruklarımda!"]] },
      { n: 'Mülteci Gemisi', a: 'gemi', p: 'cete', d: "Halkından kaçan bir gemi Kızıl Çete korsanlarınca ele geçirildi. Güverteyi kurtar.",
        l: [['yildizk', "Halkımın gemisine dokunan yıldız patlamasıyla tanışır.", 'angry'], ['m2_cete_tetikcisi', "Kraliçe! Fidye bizim!"]] },
      { n: 'Yörünge Savaşı', a: 'kozmos', p: 'bosluk', t: 'multi', d: "Halkının geri kalanı bir kara delik yörüngesinde esir. Kâhinleri düşür ve yolu aç.",
        l: [['e2_bosluk_kahini', "Halkın Hiçdev'in karnında, kraliçe."], ['yildizk', "O zaman o karnı yarıp onları çıkaracağım.", 'focus']] },
      { n: 'Hiçdev', a: 'karadelik', p: 'bosluk', b: 'b2_bosluk_titani', d: "Yıldız kümesini yutan Hiçdev'in yörüngesinde son savaş. Galaksinin gücü seninle.",
        l: [['b2_bosluk_titani', "YILDIZ... TATLI..."], ['yildizk', "Tacım bir yıldızdan yapıldı. Ve yıldızlar yanar.", 'focus'], ['anlatici', "Kraliçenin göğsündeki yıldız kalp bir güneş gibi atmaya başladı."], ['yildizk', "Yıldız patlaması!", 'shout']] },
    ],
  },
};

// ------------------------------------------------------------------ hero quest assembly
const STARS_AT = [1, 2, 3, 4, 5];
const HQ_ORDER = ROSTER.map(r => r.id).filter(id => HQ[id]);

/** Enemy level of the first mission of a hero's chain, from roster shardCost (30 → 6 … ≥122 → 52). */
export function heroQuestBaseLevel(heroId) { return Math.round(6 + Math.min(46, Math.max(0, ((COST[heroId] || 40) - 30) * 0.5))); }

function buildHeroChapter(heroId) {
  const spec = HQ[heroId];
  const N = spec.m.length;
  const base = heroQuestBaseLevel(heroId);
  const missions = spec.m.map((m, i) => {
    const id = `hq-${heroId}-${i + 1}`;
    const last = i === N - 1;
    const L = base + 8 * i;
    const stars = STARS_AT[i];
    const seed = heroId.length + i * 3;
    let stages, type;
    if (last) {
      type = 'boss';
      const mods = N >= 4 ? { enemyHp: 1.1 + 0.05 * (N - 4), enemyAtk: 1.05 } : undefined;
      stages = N >= 4 || m.t === 'multi'
        ? [killStage(m.a, m.p, L, i, 2, seed), bossStage(m.a, m.p, L + 1, i, m.b, seed + 1, mods)]
        : [bossStage(m.a, m.p, L, i, m.b, seed)];
    } else if (m.r) {
      type = 'hero_quest';
      stages = [rivalStage(m.a, m.p, L, i, m.r, Math.min(5, stars + 1), seed)];
    } else if (m.t === 'survival') {
      type = 'survival';
      stages = [survivalStage(m.a, m.p, L, i, seed)];
    } else if (m.t === 'multi') {
      type = 'multi';
      stages = m.b
        ? [killStage(m.a, m.p, L, i, 2, seed), bossStage(m.a, m.p, L + 1, i, m.b, seed + 1)]
        : [killStage(m.a, m.p, L, i, 2, seed), killStage(m.a, m.p, L + 1, i + 1, 2, seed + 2)];
    } else {
      type = 'hero_quest';
      stages = [killStage(m.a, m.p, L, i, i === 0 ? 2 : 3, seed)];
    }
    const unlock = i === 0
      ? { hero: heroId }
      : { all: [{ cleared: `hq-${heroId}-${i}` }, { heroStars: { id: heroId, n: stars } }, { level: Math.max(5, L - 5) }] };
    const dialogue = lines(m.l);
    const gold = 600 + L * 50, xp = 60 + L * 12;
    const first = {
      gold, crystals: 15 + 5 * i + (last ? 60 : 0), xp,
      shards: { [heroId]: last ? 10 : 3 + i },
      items: Object.assign({ bio_cip: 2 + Math.floor(L / 12) }, i >= 1 ? { beceri_kitabi: 1 + Math.floor(i / 2) } : {}, last && L >= 30 ? { tier_cekirdek: 1 } : {}),
    };
    if (last) first.costume = { hero: heroId, tier: 'gizli' };
    const ms = {
      id, name: m.n, desc: m.d, type, hero: heroId, idx: i + 1,
      stages, unlock, requires: { heroes: [heroId] },
      energy: type === 'boss' ? (stages.length > 1 ? 12 : 10) : type === 'multi' ? 10 : 6,
      recPower: recPowerFor(L, stars), enemyLevel: L,
      dialogue,
      rewards: { first, repeat: { gold: Math.round(300 + L * 25), xp: 30 + L * 6, shards: { [heroId]: 1 }, items: { bio_cip: 1 } } },
      stars3: ['Görevi kazan', 'Takımın canı %20\'nin üstündeyken kazan', type === 'survival' ? 'Takımın canı yarının üstündeyken hayatta kal' : 'Takımın canı yarının üstündeyken 90 saniyede kazan'],
    };
    if (m.b) ms.boss = m.b;
    if (m.r) ms.rivals = m.r.slice();
    if (i === 0 || last) ms.cutscene = makeCutscene(m.a, dialogue, heroId);
    if (last) ms.finale = true;
    return ms;
  });
  return {
    id: `hq-${heroId}`, hero: heroId, name: spec.t, arena: spec.a, arenaAlt: altOf(spec.a),
    intro: [mkLine('anlatici', spec.in)], outro: [mkLine(heroId, spec.out, 'smile')],
    missions,
  };
}

const HQ_CHAPTERS = [];
for (const id of HQ_ORDER) { try { HQ_CHAPTERS.push(buildHeroChapter(id)); } catch (e) { console.warn('[heroquests] chapter failed', id, e); } }

export const HERO_QUESTS = {
  id: 'kahraman', name: 'Kahraman Hikâyeleri',
  desc: 'Her kahramanın kendi geçmişi: kayıp dostlar, eski düşmanlar ve onları bugünkü hâline getiren savaşlar. Son görev, kahramanın gizli kostümünü açar.',
  color: '#f59e0b', unlock: { cleared: '1-3' },
  chapters: HQ_CHAPTERS,
};

// ------------------------------------------------------------------ class quest chains (12)
// Mission spec: [name, desc, arena, pack, extra] — extra: 'survival' | {boss} | 'final'
const CQ = {
  kozmik: { mentor: 'omnar', title: 'Kozmik Yolu: Yıldız Tohumu',
    desc: 'Omnar uzak bir nebulada uyanan yeni bir kozmik gücü sezdi. Yıldız tohumlarının izini sürerek o efsaneye ulaş.',
    first: ["Bir nebula yeni bir ses çıkarıyor. Yeni bir yıldız değil... yeni bir güç.", "Kozmik gücü olanlar, beni izleyin. Tohumların izi uzun."],
    last: ["İşte aradığımız. Yıldızlar onun etrafında dönüyor.", "Yıldızların seni bana getirdi. Bakalım gücüme layık mısın?"],
    m: [['Nebulanın Çağrısı', 'Nebulanın kıyısında yıldız tohumlarını yiyen boşluk ruhlarını dağıt.', 'kozmos', 'bosluk'],
      ['Meteor Kuşağı', 'Tohumların izi bir meteor kuşağından geçiyor. Kuşağa yerleşen Lejyon karakolunu temizle.', 'uzay', 'robot'],
      ['Yıldız Haritası', 'Yabancı bir gezegende kozmik haritanın parçası kovan tünellerinde saklı.', 'gezegen', 'bocek'],
      ['Kara Nebula', 'Kara bir nebulanın içinden geçerken boşluğun dalgalarına dayan.', 'karadelik', 'bosluk', 'survival'],
      ['Kozmik Fırtına', 'Efsanenin uyuduğu yeri gizleyen Hiçlik Yıldızı yolu kapatıyor.', 'kozmos', 'bosluk', { boss: 'b_hiclik_yildizi' }],
      ['Efsanenin Sınavı', 'Uyanan kozmik efsane gücünü sınamadan kimseye katılmaz. Sınavı kazan ve onu Lejyon\'a kat.', 'kozmos', 'bosluk', 'final']] },
  tanrisal: { mentor: 'volkar', title: 'Tanrısal Yolu: Gök Mührü',
    desc: 'Gökyüzündeki kadim bir mühür kırıldı ve içinden bir tanrısal güç yeryüzüne indi. Volkar onu bulmak için tanrısal kahramanları topluyor.',
    first: ["Gök bu gece iki kez gürledi. İkincisi benim değildi.", "Tanrısal kanı taşıyanlar, mührün izini sürelim."],
    last: ["Mührün içinden çıkan bu. Gökyüzü onu tanıyor.", "Mühür kırıldı, ben uyandım. Bana diz çöktürecek gücün var mı?"],
    m: [['Kırık Mühür', 'Mührün parçalarının düştüğü tapınağı gölge rahiplerinden temizle.', 'tapinak', 'golge'],
      ['Göğe Tırmanış', 'Mührün ışığı Sonsuz Kule\'nin tepesinden görünüyor. Kuleyi tutan Lejyon birliklerini aş.', 'kule', 'robot'],
      ['Zamanın Kapısı', 'Mühür zamanın içinde saklanmış. Zaman muhafızlarını geç.', 'zaman', 'zaman'],
      ['Işık Sütunları', 'Işık sütunları dolana kadar savaş alanını koru.', 'savas', 'golge', 'survival'],
      ['Düşmüş Muhafız', 'Mührün eski muhafızı Kırıkkanat ışığı kendine istiyor.', 'tapinak', 'golge', { boss: 'b2_dusmus_savasci' }],
      ['Efsanenin Sınavı', 'Mühürden doğan tanrısal güç seni sınıyor. Kazan ve onu Lejyon\'a kat.', 'kule', 'zaman', 'final']] },
  efsanevi: { mentor: 'bozkurt', title: 'Efsanevi Yolu: Kayıp Emanet',
    desc: 'Kadim bir silahın emanetçisi yüzyıllar sonra yeniden ortaya çıktı. Bozkurt, efsanevi savaşçılarla birlikte emanetin izini sürüyor.',
    first: ["Ataların masallarında anlatılan emanet uyandı. Rüzgâr onun adını fısıldıyor.", "Efsanevi silah taşıyanlar, sürü olup yola çıkalım."],
    last: ["Emanet onun elinde. Masallar doğruymuş.", "Bu emanet bin yıldır sahibini bekliyor. Bakalım sen onu taşıyabilir misin?"],
    m: [['Masalın İzi', 'Emanetin ilk izi donmuş bir bozkırda. Gölge avcılarını kovala.', 'buzul', 'golge'],
      ['Kadim Mabet', 'Emanetin saklandığı mabedi Kızıl Çete yağmalıyor.', 'tapinak', 'cete'],
      ['Yıkık Şehrin Kalıntısı', 'Emanetin kını yıkık bir şehrin altında gömülü.', 'harabe', 'robot'],
      ['Ateş Sınavı', 'Emanetin dövüldüğü volkanda alevlere dayan.', 'volkan', 'lav', 'survival'],
      ['Gölge Lordunun Hırsı', 'Karanmor emaneti kendi ordusu için istiyor.', 'tapinak', 'golge', { boss: 'b_golge_lordu' }],
      ['Efsanenin Sınavı', 'Emanetin sahibi seni düelloya çağırıyor. Kazan ve onu Lejyon\'a kat.', 'arena', 'cete', 'final']] },
  superguclu: { mentor: 'granit', title: 'Süper Güçlü Yolu: Yer Sarsıntısı',
    desc: 'Şehirde açıklanamayan depremler başladı. Granit, sarsıntıların kaynağında yeni bir süper güçlü kahraman olduğunu düşünüyor.',
    first: ["Bu sarsıntılar doğal değil. Birisi yere çok sert vuruyor.", "Güçlü olanlar benimle gelsin. Yeri dinleyelim."],
    last: ["Sarsıntıların sahibi bu. Gücü benimkine benziyor... belki daha fazlası.", "Yer benim adımlarımla sarsılır. Seninkilerle de sarsılıyor mu, görelim."],
    m: [['Çatlayan Sokaklar', 'Depremlerin ilk çatlakları şehrin ortasında. Fırsatçı çeteyi dağıt.', 'sehir', 'cete'],
      ['Yıkıntılar', 'Yıkılan mahallede mahsur kalanlara ulaş.', 'harabe', 'robot'],
      ['Magma Damarı', 'Sarsıntının izi bir magma damarına iniyor.', 'volkan', 'lav'],
      ['Sarsılan Cephe', 'Savaş alanında sarsıntılar düşmanları da çıldırttı. Dayan.', 'savas', 'robot', 'survival'],
      ['Öğütgeç Uyanıyor', 'Depremleri Öğütgeç\'in sondajı sanıyordun. Yarı haklıydın.', 'harabe', 'robot', { boss: 'b2_dunya_yiyen' }],
      ['Efsanenin Sınavı', 'Sarsıntıların gerçek sahibi gücünü seninle ölçmek istiyor. Kazan ve onu Lejyon\'a kat.', 'arena', 'cete', 'final']] },
  teknolojik: { mentor: 'titanx', title: 'Teknolojik Yolu: Prototip Sinyali',
    desc: 'Titan-X bilinmeyen bir prototipten gelen şifreli bir sinyal yakaladı. Sinyalin sahibi, çağının ötesinde bir dahi.',
    first: ["Bu şifreleme benim kullandığımdan iki nesil ileride. Etkileyici. Biraz da sinir bozucu.", "Teknoloji ustaları, sinyali takip ediyoruz."],
    last: ["Sinyalin kaynağı burada. Bu tasarım... bunu ben bile düşünmemiştim.", "Prototipim sınanmadan kimseye katılmaz. Sınayalım mı?"],
    m: [['Şifreli Sinyal', 'Sinyalin yayıldığı laboratuvarı ele geçiren dronları temizle.', 'lab', 'robot'],
      ['Üs Baskını', 'Lejyon sinyali kopyalamak için bir üs kurmuş.', 'ussu', 'robot'],
      ['Yörünge Rölesi', 'Sinyal bir uzay gemisindeki röleden geçiyor.', 'gemi', 'cete'],
      ['Aşırı Yük', 'Röle aşırı yüklenirken laboratuvarı koru.', 'lab', 'robot', 'survival'],
      ['Demir Han\'ın Kopyası', 'Demir Han prototipi kendi ordusuna bağlamak istiyor.', 'ussu', 'robot', { boss: 'b_robot_imparator' }],
      ['Efsanenin Sınavı', 'Prototipin yaratıcısı teknolojini sınıyor. Kazan ve onu Lejyon\'a kat.', 'lab', 'robot', 'final']] },
  buyucu: { mentor: 'sirius', title: 'Büyücü Yolu: Rün Sarmalı',
    desc: 'Akademinin gökyüzünde kendi kendine dönen bir rün sarmalı belirdi. Sirius sarmalı çizen büyücüyü arıyor.',
    first: ["Bu rünler kimsenin elinden çıkmamış gibi... ama çok düzenli.", "Büyü bilenler, sarmalın merkezine gidiyoruz."],
    last: ["Sarmalı çizen el bu. Rünler ona bir kalp gibi bağlı.", "Rünlerim sana açılmaz. Önce benimkileri bozmalısın."],
    m: [['Rün İzleri', 'Rün izlerinin düştüğü tapınakta gölge büyücüleri toplanmış.', 'tapinak', 'golge'],
      ['Kristal Orman', 'Rünlerin ışığı kristal ormanında yankılanıyor.', 'orman', 'kristal'],
      ['Boyut Kapısı', 'Sarmal bir boyut kapısına bağlanıyor.', 'kapi', 'zaman'],
      ['Dönen Zaman', 'Zaman tapınağında sarmal çözülene kadar dayan.', 'zaman', 'zaman', 'survival'],
      ['Soytarının Hilesi', 'Kahkahan sarmalı kendi oyunu için çalmak istiyor.', 'kapi', 'zaman', { boss: 'b2_boyut_soytari' }],
      ['Efsanenin Sınavı', 'Sarmalın büyücüsü seni rün düellosuna çağırıyor. Kazan ve onu Lejyon\'a kat.', 'tapinak', 'golge', 'final']] },
  mutant: { mentor: 'magma', title: 'Mutant Yolu: Uyanış Dalgası',
    desc: 'Şehirde bir uyanış dalgası yayılıyor; gençlerin güçleri bir gecede beliriyor. Magma Kız dalganın kaynağındaki güçlü mutantı arıyor.',
    first: ["Benim güçlerim de böyle bir gecede uyanmıştı. Bu sefer çok daha büyük bir şey var.", "Mutantlar, birbirimizi bulma zamanı!"],
    last: ["Dalganın kalbi bu. Gücü kendi kendine büyüyor.", "Gücüm kimsenin deneyi değil. Bunu anlayacak kadar güçlü müsün?"],
    m: [['Uyanış Gecesi', 'Güçleri yeni uyanan gençleri avlayan çete üyelerini durdur.', 'sehir', 'cete'],
      ['Gizli Laboratuvar', 'Uyanan mutantları toplayan gizli bir laboratuvar var.', 'lab', 'robot'],
      ['Değişen Orman', 'Dalga ormanı da değiştirdi; böcekler devleşti.', 'orman', 'bocek'],
      ['Kontrolsüz Güç', 'Yıkıntılarda kontrolünü kaybeden güçlerin ortasında dayan.', 'harabe', 'bocek', 'survival'],
      ['Kovan Ana\'nın Deneyi', 'Laboratuvarın arkasında Kovan Ana\'nın mutasyon kovanı var.', 'lab', 'bocek', { boss: 'b_bocek_kralice' }],
      ['Efsanenin Sınavı', 'Dalganın kalbindeki mutant sana güvenmeden önce seninle dövüşmek istiyor. Kazan ve onu Lejyon\'a kat.', 'sehir', 'cete', 'final']] },
  uzayli: { mentor: 'nova', title: 'Uzaylı Yolu: Yabancı Sinyal',
    desc: 'Yıldızkurdu\'nun gemisi tanımadığı bir dilde bir yardım çağrısı yakaladı. Çağrının sahibi galaksinin en ilginç ödülü olabilir.',
    first: ["Bu dil hiçbir haritada yok. Demek ki ödülü de hiçbir listede yok.", "Uzaylılar, tayfa toplanıyor. Rota: bilinmeyen."],
    last: ["Çağrının sahibi bu. Ödülü para değil, kendisi.", "Galaksinin öbür ucundan geldim. Benimle yürüyecek kadar güçlü müsün?"],
    m: [['Yardım Çağrısı', 'Çağrının geldiği hurda gemide korsanlar var.', 'gemi', 'cete'],
      ['Yabancı Toprak', 'Sinyal yabancı bir gezegenin yüzeyinden geliyor.', 'gezegen', 'bocek'],
      ['Yörünge Karakolu', 'Lejyon sinyali susturmak için yörüngede bir karakol kurdu.', 'uzay', 'robot'],
      ['Parazit Fırtınası', 'Gezegenin parazit fırtınası geçene kadar dayan.', 'gezegen', 'bocek', 'survival'],
      ['Vızırana\'nın Ağı', 'Çağrının sahibini Vızırana kovanında esir tutuyor.', 'gezegen', 'bocek', { boss: 'b2_kovan_imparatorice' }],
      ['Efsanenin Sınavı', 'Kurtardığın yabancı, sana güvenmek için seni sınıyor. Kazan ve onu Lejyon\'a kat.', 'gemi', 'cete', 'final']] },
  boyutlar: { mentor: 'golge', title: 'Boyutlar Arası Yolu: Yarık Haritası',
    desc: 'Gölge Pençe gölgelerin arasında yeni bir yarık haritası buldu. Haritayı çizen, boyutlar arasında yürüyebilen biri.',
    first: ["Gölgeler bana bir harita gösterdi. Her çizgisi başka bir dünyaya açılıyor.", "Boyutlar arasında yürüyenler, kapıdan geçiyoruz."],
    last: ["Haritayı çizen el bu. Her adımı başka bir boyutta.", "Bütün kapıları ben açtım. Bakalım sen kaçını kapatabileceksin."],
    m: [['Gölgedeki Yarık', 'Haritanın ilk yarığı boyut kapısında. Muhafızları geç.', 'kapi', 'zaman'],
      ['Zamansız Koridor', 'Yarık zaman tapınağının koridorlarına açılıyor.', 'zaman', 'zaman'],
      ['Başka Bir Şehir', 'Yarığın öbür yanında yıkılmış başka bir şehir var.', 'harabe', 'golge'],
      ['Kapanan Kapılar', 'Kapılar kapanırken arada kalan dünyalara dayan.', 'kapi', 'bosluk', 'survival'],
      ['Çağyutan', 'Zaman yılanı Çağyutan haritayı yutmak istiyor.', 'karadelik', 'zaman', { boss: 'b2_zaman_yilani' }],
      ['Efsanenin Sınavı', 'Haritanın sahibi seni boyutlar arası bir düelloya çağırıyor. Kazan ve onu Lejyon\'a kat.', 'kapi', 'zaman', 'final']] },
  savasci: { mentor: 'okcu', title: 'Savaşçı Yolu: Kılıç Yemini',
    desc: 'Yıldız Kolezyumu\'nda kimsenin yenemediği bir savaşçı ortaya çıktı. Atmaca, onu Lejyon\'a katmak için savaşçıları topluyor.',
    first: ["Kolezyumdaki savaşçı hiç ıskalamıyor diyorlar. Ben de öyle.", "Savaşçılar, yemininizi hatırlayın. Kolezyuma gidiyoruz."],
    last: ["İşte o. Duruşunda tek bir boşluk yok.", "Yüz düello, yüz zafer. Yüz birincisi sen misin?"],
    m: [['Kolezyumun Kapısı', 'Kolezyuma girmek için çete dövüşçülerini yen.', 'arena', 'cete'],
      ['Ormandaki Usta', 'Savaşçının eski ustası ormanda saklanıyor.', 'orman', 'bocek'],
      ['Yemin Tapınağı', 'Savaşçının yemin ettiği tapınağı gölge şövalyeleri işgal etmiş.', 'tapinak', 'golge'],
      ['Bitmeyen Savaş', 'Savaş alanında dalga dalga gelen düşmanlara dayan.', 'savas', 'robot', 'survival'],
      ['Kara Sancak', 'Kara Sancak, savaşçıyı kendi ordusuna katmak istiyor.', 'savas', 'golge', { boss: 'b2_kara_sancak' }],
      ['Efsanenin Sınavı', 'Yenilmez savaşçı kolezyumda seni bekliyor. Kazan ve onu Lejyon\'a kat.', 'arena', 'cete', 'final']] },
  destek: { mentor: 'sancak', title: 'Destek Yolu: Şafak Işığı',
    desc: 'Savaşın en karanlık yerlerinde yaralıları iyileştiren gizemli bir ışık görülüyor. Sancak, o ışığın sahibini arıyor.',
    first: ["Yaralılar bir ışıktan söz ediyor. Benim ışığım değil, ama aynı sıcaklıkta.", "Destekçiler, arkamda durun. Işığın peşindeyiz."],
    last: ["Işık bu. Yorgun yüreklere cesaret veren el bu.", "Ben kimseyi bırakmam. Peki sen? Önce arkanda duracak gücüm var mı, görelim."],
    m: [['Yaralılar Kampı', 'Işığın görüldüğü kampı çete saldırısından koru.', 'harabe', 'cete'],
      ['Karanlık Sokaklar', 'Şehirde ışıkları söndüren gölgeler var.', 'sehir', 'golge'],
      ['Şifa Mabedi', 'Işığın kaynağı eski bir şifa mabedinde.', 'tapinak', 'golge'],
      ['Son Sığınak', 'Sığınak boşaltılana kadar yaralıları savun.', 'harabe', 'robot', 'survival'],
      ['Karanmor\'un Gecesi', 'Karanmor ışığı sonsuza dek söndürmek istiyor.', 'savas', 'golge', { boss: 'b_golge_lordu' }],
      ['Efsanenin Sınavı', 'Işığın sahibi kime güveneceğini bir sınavla seçiyor. Kazan ve onu Lejyon\'a kat.', 'tapinak', 'golge', 'final']] },
  hiz: { mentor: 'kivilcim', title: 'Hız Yolu: Şimşek İzi',
    desc: 'Şehrin üstünde göz açıp kapayıncaya kadar kaybolan bir iz var. Kıvılcım, kendisinden hızlı birini ilk kez görüyor.',
    first: ["Benden hızlı biri mi? İmkânsız. Ama iz gerçek.", "Hız tutkunları, toplanın! Bu yarışı kaybetmeyeceğiz."],
    last: ["Yakaladık! Yani... o bizi bekledi galiba.", "Bana yetişebildin. Şimdi bakalım bana dayanabilecek misin?"],
    m: [['Şimşek İzi', 'İzin geçtiği sokaklarda çete motorcuları var.', 'sehir', 'cete'],
      ['Kule Yarışı', 'İz Sonsuz Kule\'ye tırmanıyor. Dronları geç.', 'kule', 'robot'],
      ['Hız Laboratuvarı', 'İzin sahibini yakalamak isteyen bir Lejyon üssü var.', 'ussu', 'robot'],
      ['Nefes Kesen Koşu', 'Şehirde peşine takılan sürüye dayan.', 'sehir', 'robot', 'survival'],
      ['Demirkanat\'ın Avı', 'Mekanik ejder Demirkanat hızlı olanı avlamak istiyor.', 'kule', 'robot', { boss: 'b_mekanik_ejder' }],
      ['Efsanenin Sınavı', 'Şimşek izinin sahibi seni son bir yarışa çağırıyor. Kazan ve onu Lejyon\'a kat.', 'sehir', 'cete', 'final']] },
};
const CQ_LEVELS = [14, 22, 31, 40, 50, 62];
const CQ_NEED = [1, 1, 2, 2, 3, 3];     // owned heroes of the class
const CQ_LV = [10, 18, 26, 35, 45, 56]; // max hero level needed

/** First generated hero of a class, via data/heroes.js heroesByClass (never throws). */
export function firstGeneratedOfClass(cls) {
  try {
    const list = Reg.heroesByClass?.(cls) || [];
    for (const h of list) {
      const id = typeof h === 'string' ? h : h?.id;
      const gen = typeof h === 'string' ? /^g\d{4}$/.test(h) : (h?.gen || /^g\d{4}$/.test(String(id)));
      if (id && gen) return id;
    }
    const all = Reg.HERO_LIST || [];
    for (const h of all) if (h?.cls === cls && h?.gen) return h.id;
  } catch (e) { console.warn('[heroquests] heroesByClass failed', cls, e); }
  return null;
}
function heroName(id) { try { return Reg.HERO?.[id]?.name || Reg.heroDef?.(id)?.name || null; } catch { return null; } }
function className(cls) { try { return Reg.CLASSES?.[cls]?.name || Reg.CLASS_NAMES?.[cls] || cls; } catch { return cls; } }

export const CHAIN_UNLOCKS = {};

function buildClassChain(cls) {
  const spec = CQ[cls];
  const gid = firstGeneratedOfClass(cls);
  CHAIN_UNLOCKS[cls] = gid;
  const gname = (gid && heroName(gid)) || 'Kayıp Efsane';
  const mentor = spec.mentor;
  const chainId = `cq-${cls}`;
  const missions = spec.m.map((m, i) => {
    const [name, desc, arena, pack, extra] = m;
    const id = `${chainId}-${i + 1}`;
    const L = CQ_LEVELS[i];
    const last = i === spec.m.length - 1;
    const seed = cls.length + i * 2;
    let type = 'hero_quest', stages;
    if (extra === 'survival') { type = 'survival'; stages = [survivalStage(arena, pack, L, i, seed)]; }
    else if (extra && extra.boss) { type = 'boss'; stages = [killStage(arena, pack, L, i, 2, seed), bossStage(arena, pack, L + 1, i, extra.boss, seed + 1, { enemyHp: 1.1 })]; }
    else if (extra === 'final') {
      type = 'multi';
      stages = [killStage(arena, pack, L, i, 2, seed)];
      if (gid) stages.push(rivalStage(arena, pack, L + 2, i, [gid], 4, seed + 1));
      else stages.push(killStage(arena, pack, L + 2, i + 1, 3, seed + 1));
    } else stages = [killStage(arena, pack, L, i, i === 0 ? 2 : 3, seed)];
    const conds = [{ cls: { id: cls, n: CQ_NEED[i] } }, { level: CQ_LV[i] }];
    if (i === 0) conds.push({ cleared: '1-8' }); else conds.unshift({ cleared: `${chainId}-${i}` });
    let dialogue;
    if (i === 0) dialogue = [mkLine('anlatici', spec.desc), mkLine(mentor, spec.first[0], 'focus'), mkLine(mentor, spec.first[1], 'shout')];
    else if (last) dialogue = [mkLine(mentor, spec.last[0], 'surprised'), ...(gid ? [mkLine(gid, spec.last[1], 'smirk')] : [mkLine('anlatici', spec.last[1])]), mkLine('anlatici', `${gname} silahını kaldırdı. Sınav başladı.`)];
    else dialogue = [mkLine(mentor, desc, 'focus')];
    const first = {
      gold: 900 + L * 60, crystals: 25 + 10 * i + (last ? 120 : 0), xp: 80 + L * 14,
      items: Object.assign({ bio_cip: 3 + Math.floor(L / 10) }, i >= 2 ? { beceri_kitabi: 2 } : {}, i >= 4 ? { tier_cekirdek: 1 } : {}),
    };
    if (gid && i >= 1 && !last) first.shards = { [gid]: 4 + i };
    if (last && gid) first.unlockHero = gid;
    const ms = {
      id, name, desc, type, cls, idx: i + 1, stages,
      unlock: { all: conds }, requires: { cls: [cls] },
      energy: type === 'boss' || type === 'multi' ? 12 : 8,
      recPower: recPowerFor(L, 1 + Math.floor(i / 2)), enemyLevel: L,
      dialogue,
      rewards: { first, repeat: Object.assign({ gold: 400 + L * 25, xp: 40 + L * 6, items: { bio_cip: 1 } }, gid ? { shards: { [gid]: 1 } } : {}) },
      stars3: ['Görevi kazan', 'Takımın canı %20\'nin üstündeyken kazan', type === 'survival' ? 'Takımın canı yarının üstündeyken hayatta kal' : 'Takımın canı yarının üstündeyken 90 saniyede kazan'],
    };
    if (extra && extra.boss) ms.boss = extra.boss;
    if (last) {
      ms.finale = true;
      if (gid) { ms.rivals = [gid]; ms.unlockHero = gid; ms.unlockHeroName = gname; }
      ms.desc = `${desc} Ödül: ${gname} kahramanı.`;
    }
    if (i === 0 || last) ms.cutscene = makeCutscene(arena, dialogue, mentor);
    return ms;
  });
  return {
    id: chainId, cls, name: `${className(cls)} Yolu`, title: `${spec.title} — Ödül: ${gname}`, chainTitle: spec.title,
    desc: spec.desc, mentor, unlockHero: gid, unlockHeroName: gname,
    arena: spec.m[0][2], arenaAlt: altOf(spec.m[0][2]),
    intro: [mkLine('anlatici', spec.desc), mkLine(mentor, spec.first[0], 'focus')],
    outro: [mkLine(mentor, `${gname} artık Lejyon'un bir parçası.`, 'smile')],
    missions,
  };
}

const CHAINS = [];
for (const cls of Object.keys(CQ)) { try { CHAINS.push(buildClassChain(cls)); } catch (e) { console.warn('[heroquests] chain failed', cls, e); } }

const CLASS_SAGA_META = {
  id: 'sinif', name: 'Sınıf Yolları',
  desc: 'On iki sınıfın her biri için altı görevlik bir yol. Her yolun sonunda o sınıfın kayıp bir efsanesi Lejyon\'a katılır.',
  color: '#38bdf8', unlock: { cleared: '1-8' },
};
export const CLASS_QUESTS = { ...CLASS_SAGA_META, chapters: CHAINS };
/** Array of 12 class chains; also Saga-shaped (id/name/desc/color/unlock/chapters) for engines that expect a saga. */
export const QUEST_CHAINS = Object.assign(CHAINS.slice(), CLASS_SAGA_META);
QUEST_CHAINS.chapters = QUEST_CHAINS;

// ------------------------------------------------------------------ lookups
export const ALL_QUEST_MISSIONS = [];
export const QUEST_MISSION = {};
for (const ch of [...HQ_CHAPTERS, ...CHAINS]) for (const m of ch.missions) { ALL_QUEST_MISSIONS.push(m); QUEST_MISSION[m.id] = m; }

export function heroQuestChapter(heroId) { return HQ_CHAPTERS.find(c => c.hero === heroId) || null; }
export function finalQuestOf(heroId) { const c = heroQuestChapter(heroId); return c ? c.missions[c.missions.length - 1].id : null; }
export function chainOf(cls) { return CHAINS.find(c => c.cls === cls) || null; }
