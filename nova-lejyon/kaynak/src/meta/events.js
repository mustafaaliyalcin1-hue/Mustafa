// NOVA LEJYON v2 — weekly events (agent "events"). CONTRACT_V2.md §10.
//
// Exports
//   EVENTS {ev1..ev8}, EVENT_IDS, EVENT_LIST, EVENT_MISSION {missionId: mission}, TOKEN_ID ('etkinlik_jetonu'), TICKET_ID ('cagri_bileti')
//   weekInfo(t) → {key, serial, start, end, isoYear, week}      (ISO week, local time; serial = weeks since 1970-01-05)
//   currentEvent(t?) → event def of this ISO week (rotates ev1..ev8 by week serial)
//   eventTimeLeft(t?) → ms until the next Monday 00:00 · formatTimeLeft(ms) → '3g 04:12:55'
//   eventState() → getS().events (rolled over to the current week)
//   tokens(), addTokens(n), ticketCount()
//   missionLevel(mid), missionConfig(mid, level?) → battle config, missionRecPower(mid), missionStars(mid), missionLock(mid) → '' | reason
//   playEventMission(mid) → Promise<Result|null>  (pickTeam → class check → energy → startBattle → settle → grant → showResults)
//   settleEventMission(mid, result) → {rewards, points, tokens, first}   (pure-ish settle used by playEventMission; testable)
//   dailyBonus() → {available, day, rewards} · claimDailyBonus() → rewards|null
//   eventShop(evId?) → [ShopEntry] · buyEventItem(entryId) → {ok, reason?, rewards?}
//   leaderboard(t?) → [{name, score, me, rank}] · myScore() · myRank()
//   RANK_REWARDS, claimRankReward() → rewards|null (last week's final rank)
//   createStorm(ctx, storm) → {update(), stop(), strikes}  (elemental storm used by 'firtina' missions)
//   __setNow(fn|null) (tests)
// Screen 'events' registered with the shell (banner + countdown + missions / shop / leaderboard tabs).
//
// Save: getS().events = { week, serial, evId, cleared:{mid:stars}, best:{mid:points}, plays:{mid:n}, bought:{entryId:n},
//                         login:{day, count}, pendingRank?:{week, evId, rank, score, rewards}, totalTokens }
// Event tokens / summon tickets live in getS().inventory.items ('etkinlik_jetonu' / 'cagri_bileti') so inventory screens
// and economy see them even before economy-v2 defines the item entries.
import { getS, saveSoon, save } from '../core/save.js';
import { on, emit } from '../core/events.js';
import { clamp, fmt, seeded, hashStr, dayKey } from '../core/util.js';
import * as HD from '../data/heroes.js';
import * as P from './progression.js';
import * as Battle from '../combat/battle.js';
import * as Meta from '../ui/meta.js';
import * as Shell from '../ui/shell.js';
import * as Dom from '../ui/dom.js';
import * as Rn from '../core/render.js';
import * as Por from '../ui/portraits.js';
import * as En from '../models/enemies.js';
import * as AU from '../audio/audio.js';
import * as AR from '../models/arenaRegistry.js';

export const TOKEN_ID = 'etkinlik_jetonu';
export const TICKET_ID = 'cagri_bileti';
const DAY = 86400000, WEEK = 7 * DAY;

// ------------------------------------------------------------------ helpers
const safe = (fn, fb) => { try { const v = fn(); return v === undefined ? fb : v; } catch (e) { return fb; } };
const hasDOM = () => typeof document !== 'undefined';
const sfx = (n, o) => { try { AU.audio?.play?.(n, o); } catch (e) { /* no audio */ } };
const toast = (t, o) => { try { if (Shell.toast) Shell.toast(t, o); else console.log('[toast]', t); } catch (e) { console.log('[toast]', t); } };
const heroDef = (id) => safe(() => HD.HERO?.[id] || HD.heroDef?.(id), null) || null;
const heroName = (id) => heroDef(id)?.name || id;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CLASS_TR = { kozmik: 'Kozmik', tanrisal: 'Tanrısal', efsanevi: 'Efsanevi', superguclu: 'Süper Güçlü', teknolojik: 'Teknolojik', buyucu: 'Büyücü',
  mutant: 'Mutant', uzayli: 'Uzaylı', boyutlar: 'Boyutlar Arası', savasci: 'Savaşçı', destek: 'Destek', hiz: 'Hız Uzmanı' };
const className = (c) => safe(() => HD.CLASS_NAMES?.[c] || HD.CLASSES?.[c]?.name, null) || CLASS_TR[c] || c;
const EL_TR = { fire: 'Ateş', ice: 'Buz', lightning: 'Şimşek', water: 'Su', nature: 'Doğa', void: 'Boşluk', light: 'Işık', shadow: 'Gölge', cosmic: 'Kozmik',
  tech: 'Teknoloji', sound: 'Ses', time: 'Zaman', crystal: 'Kristal', physical: 'Fiziksel', chaos: 'Kaos', poison: 'Zehir' };
const EL_COLOR = { fire: '#ff6a2a', ice: '#8fe3ff', lightning: '#ffe14a', water: '#3aa8ff', nature: '#5fd35a', void: '#8a4dff', light: '#fff2b0', shadow: '#6b5a8e',
  cosmic: '#c77dff', tech: '#4dffd2', sound: '#ff9ad5', time: '#ffd27a', crystal: '#9ff5ff', physical: '#e8e2d6', chaos: '#ff3b6b', poison: '#9be84a' };
const EL_FX = { poison: 'nature', physical: 'physical' }; // element → FxKey (others share the same name)

let nowFn = null;
/** Tests: override the clock (fn → ms). null restores Date.now. */
export function __setNow(fn) { nowFn = typeof fn === 'function' ? fn : null; }
const now = () => (nowFn ? nowFn() : Date.now());

// ------------------------------------------------------------------ ISO week
/** ISO week of time t (local time). serial counts weeks since Monday 1970-01-05 (drives the rotation). */
export function weekInfo(t = now()) {
  const d = new Date(t);
  const dow = (d.getDay() + 6) % 7; // Monday = 0
  const mon = new Date(d.getFullYear(), d.getMonth(), d.getDate() - dow);
  const next = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 7);
  const thu = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 3);
  const isoYear = thu.getFullYear();
  const jan4 = new Date(isoYear, 0, 4);
  const w1 = new Date(isoYear, 0, 4 - ((jan4.getDay() + 6) % 7));
  const week = 1 + Math.round((Date.UTC(mon.getFullYear(), mon.getMonth(), mon.getDate()) - Date.UTC(w1.getFullYear(), w1.getMonth(), w1.getDate())) / WEEK);
  const serial = Math.round((Date.UTC(mon.getFullYear(), mon.getMonth(), mon.getDate()) - Date.UTC(1970, 0, 5)) / WEEK);
  return { key: `${isoYear}-W${String(week).padStart(2, '0')}`, isoYear, week, serial, start: mon.getTime(), end: next.getTime() };
}

// ------------------------------------------------------------------ event definitions (original content)
// Each event: theme + enemy pools + 8 hand-named missions built from 8 archetypes below.
const EVENT_DEFS = [
  { id: 'ev1', name: 'Demir Şafak Kuşatması', theme: 'Demir Lejyon istilası', icon: '⚙️', faction: 'demir_lejyon',
    desc: 'Demir Lejyon\'un fabrika gemileri şafakla birlikte şehre indi. Montaj hatlarını sustur, Kuşatma Çekirdeği\'ni parçala.',
    colors: { a: '#ff8a3d', b: '#1d2a44', glow: '#ffd08a' }, cls: 'hiz', storm: ['lightning', 'water', 'tech'], arenas: ['ussu', 'lab', 'sehir', 'gemi'],
    minions: ['m_robot', 'm2_kalkan_birimi', 'm2_kivilcim_topcusu', 'm_nisanci'], elites: ['e_komutan', 'e2_demir_yargic', 'e2_simsek_muhafizi', 'e_dev_robot'],
    flyers: ['m_drone', 'm2_tamir_dronu', 'm2_kara_kuzgun'], bosses: ['b2_dunya_yiyen', 'b2_firtina_devi', 'b_mekanik_ejder'], final: 'b_robot_imparator',
    twist: { name: 'Zırhlı Birlikler', mods: { enemyDef: 1.35 } },
    names: ['Paslı Öncüler', 'Yıldırım Koşusu', 'Drone Bulutu', 'Montaj Hattı Baskını', 'Manyetik Fırtına', 'Kuşatma Gecesi', 'Çelik Devler Geçidi', 'Kuşatma Çekirdeği'] },
  { id: 'ev2', name: 'Gölge Ayini Gecesi', theme: 'Gölge Tarikatı\'nın kara ayini', icon: '🌑', faction: 'golge_tarikati',
    desc: 'Tarikat, ay tutulmasında unutulmuş tapınakta bir kapı açmaya çalışıyor. Rahipleri dağıt, ayini yarıda kes.',
    colors: { a: '#a77bff', b: '#160f2b', glow: '#e0ccff' }, cls: 'tanrisal', storm: ['shadow', 'light', 'void'], arenas: ['tapinak', 'hiclik', 'orman', 'harabe'],
    minions: ['m_golge', 'm2_golge_rahibi', 'm2_golge_suikastci'], elites: ['e_golge_sovalye', 'e_buyucu', 'e2_tarikat_basrahibi'],
    flyers: ['m2_kara_kuzgun', 'm2_bosluk_ruhu', 'e2_bosluk_kahini'], bosses: ['b2_kara_sancak', 'b2_dusmus_savasci', 'b2_bosluk_titani'], final: 'b_golge_lordu',
    twist: { name: 'Gölge Hızı', mods: { enemySpd: 1.3 } },
    names: ['Mum Işığı Pususu', 'Kutsal Muhafızlar', 'Kuzgun Sürüsü', 'Mühür Kırıcılar', 'Tutulma Fırtınası', 'Sonsuz Gece', 'Düşmüş Sancaklar', 'Ayin Odası'] },
  { id: 'ev3', name: 'Kovan Uyanışı', theme: 'Böcek Kovanı\'nın bahar göçü', icon: '🐝', faction: 'bocek_kovani',
    desc: 'Yeraltı kovanı uyandı; asit yağmuru ormanları yakıyor. Kovan Ana\'nın yuvasına inmeden sürüleri seyrelt.',
    colors: { a: '#a3e635', b: '#13240f', glow: '#e9ff9a' }, cls: 'savasci', storm: ['poison', 'fire', 'nature'], arenas: ['orman', 'gezegen', 'volkan', 'harabe'],
    minions: ['m_bocek', 'm2_asit_tukuren', 'm2_siskin_kese'], elites: ['e2_kovan_muhafizi', 'e_dev_robot', 'e2_kizil_patron'],
    flyers: ['m2_igne_ari', 'm_drone', 'm2_bosluk_ruhu'], bosses: ['b2_kovan_imparatorice', 'b2_dunya_yiyen', 'b2_kristal_ejder'], final: 'b_bocek_kralice',
    twist: { name: 'Kovan Bolluğu', mods: { enemyHp: 0.8, enemyAtk: 1.2 }, extra: 2 },
    names: ['Yuva Kapısı', 'Kılıç Ustaları', 'İğne Fırtınası', 'Asit Tünelleri', 'Zehirli Bahar', 'Sürü Gecesi', 'İmparatoriçe Muhafızları', 'Kovan Ana\'nın Tahtı'] },
  { id: 'ev4', name: 'Kum Saati Turnuvası', theme: 'Zaman Muhafızları\'nın sınavı', icon: '⏳', faction: 'zaman_muhafizlari',
    desc: 'Muhafızlar kahramanları zamanın dışındaki bir arenaya çağırdı. Her saniye bir sınav, her dalga başka bir çağdan.',
    colors: { a: '#ffd27a', b: '#2a1e0c', glow: '#fff0c4' }, cls: 'boyutlar', storm: ['time', 'sound', 'crystal'], arenas: ['zaman', 'tapinak', 'harabe', 'kule'],
    minions: ['m_zaman', 'm2_saat_nobetcisi', 'm2_kum_okcusu'], elites: ['e2_cag_sovalyesi', 'e_komutan', 'e2_simsek_muhafizi'],
    flyers: ['m2_bosluk_ruhu', 'm2_kara_kuzgun', 'e2_bosluk_kahini'], bosses: ['b2_zaman_yilani', 'b2_boyut_soytari', 'b2_kadim_hukumdar'], final: 'b_zaman_bekcisi',
    twist: { name: 'Hızlandırılmış Zaman', mods: { enemySpd: 1.2, heroAtk: 1.15 } },
    names: ['İlk Kum Tanesi', 'Boyut Gezginleri', 'Kanatlı Saatler', 'Geri Sayım', 'Çağ Fırtınası', 'Donmuş An', 'Çağlar Akını', 'Devran\'ın Huzuru'] },
  { id: 'ev5', name: 'Boşluk Tutulması', theme: 'Boşluk Kültü\'nün yıldız yutan tutulması', icon: '🕳️', faction: 'bosluk_kultu',
    desc: 'Kült, istasyonun reaktörünü kara bir yıldıza bağladı. Tutulma tamamlanmadan bağları kopar.',
    colors: { a: '#8a4dff', b: '#0b0820', glow: '#c9a8ff' }, cls: 'kozmik', storm: ['void', 'cosmic', 'light'], arenas: ['uzay', 'gemi', 'hiclik', 'gezegen'],
    minions: ['m2_hiclik_sifacisi', 'm_golge', 'm2_golge_rahibi'], elites: ['e2_bosluk_kahini', 'e_buyucu', 'e2_tarikat_basrahibi'],
    flyers: ['m2_bosluk_ruhu', 'e2_bosluk_kahini', 'm2_tamir_dronu'], bosses: ['b2_bosluk_titani', 'b2_kadim_hukumdar', 'b2_zaman_yilani'], final: 'b_hiclik_yildizi',
    twist: { name: 'Boşluk Baskısı', mods: { heroHp: 0.8, heroAtk: 1.3 } },
    names: ['Reaktör Koridoru', 'Kozmik Çağrı', 'Ruh Akını', 'Yıldız Bağları', 'Kara Yıldız Fırtınası', 'Kara Ufuk', 'Hiçlik Devleri', 'Kara Yıldızın Kalbi'] },
  { id: 'ev6', name: 'Kızıl Çete Festivali', theme: 'Kızıl Çete\'nin yeraltı dövüş festivali', icon: '🔥', faction: 'kizil_cete',
    desc: 'Çete, yıkık şehirde kanunsuz bir festival düzenliyor. Kabadayıları devir, Kızıl Patron\'un ödül kemerini al.',
    colors: { a: '#ff4d5e', b: '#2a0b10', glow: '#ffb3ba' }, cls: 'superguclu', storm: ['fire', 'lightning', 'water'], arenas: ['sehir', 'harabe', 'arena', 'volkan'],
    minions: ['m2_cete_kabadayisi', 'm2_cete_tetikcisi', 'm2_patlayici_kurye', 'm_nisanci'], elites: ['e2_kizil_patron', 'e2_hurda_mekanik', 'e_komutan'],
    flyers: ['m_drone', 'm2_igne_ari', 'm2_tamir_dronu'], bosses: ['b2_boyut_soytari', 'b2_dunya_yiyen', 'b_lav_titan'], final: 'b2_firtina_devi',
    twist: { name: 'Kızıl Öfke', mods: { enemyAtk: 1.3 } },
    names: ['Sokak Açılışı', 'Ağır Sıklet Gecesi', 'Kamikaze Gösterisi', 'Kemer Elemeleri', 'Neon Fırtınası', 'Festival Kaosu', 'Şampiyonlar Kafesi', 'Kızıl Kemer Finali'] },
  { id: 'ev7', name: 'Kristal Yağmuru', theme: 'Gökten düşen kristal göktaşları', icon: '💎', faction: 'karanlik_konsey',
    desc: 'Kristal bir kuyruklu yıldız dağıldı; parçaları canlanıp her şeyi kristalleştiriyor. Rezonansı durdur.',
    colors: { a: '#67e8f9', b: '#061f2a', glow: '#d6fbff' }, cls: 'buyucu', storm: ['crystal', 'ice', 'sound'], arenas: ['buzul', 'gezegen', 'kule', 'orman'],
    minions: ['m_kristal', 'm_lav', 'm2_kalkan_birimi'], elites: ['e_dev_robot', 'e2_cag_sovalyesi', 'e_buyucu'],
    flyers: ['m2_bosluk_ruhu', 'm_drone', 'm2_igne_ari'], bosses: ['b_kristal_dev', 'b2_bosluk_titani', 'b2_firtina_devi'], final: 'b2_kristal_ejder',
    twist: { name: 'Kristal Zırh', mods: { enemyDef: 1.4, enemyHp: 0.85 } },
    names: ['Düşen Parçalar', 'Rün Okulu', 'Kristal Kanatlar', 'Buzul Kuşatması', 'Rezonans Fırtınası', 'Donan Vadi', 'Prizma Devleri', 'Prizmora\'nın Şarkısı'] },
  { id: 'ev8', name: 'Kadim Taht Savaşı', theme: 'Kadim Hükümdar\'ın dönüşü', icon: '👑', faction: 'karanlik_konsey',
    desc: 'Evrenlerin ilk hükümdarı uyandı ve bütün çetelere taç sözü verdi. Sonsuz Kule\'nin tepesinde tahtı devir.',
    colors: { a: '#ffc94a', b: '#22140a', glow: '#fff1c2' }, cls: 'mutant', storm: ['cosmic', 'chaos', 'light'], arenas: ['kule', 'tapinak', 'uzay', 'arena'],
    minions: ['m2_cete_kabadayisi', 'm2_golge_suikastci', 'm2_saat_nobetcisi', 'm_robot'], elites: ['e2_demir_yargic', 'e2_cag_sovalyesi', 'e2_kizil_patron', 'e2_tarikat_basrahibi'],
    flyers: ['e2_bosluk_kahini', 'm2_kara_kuzgun', 'm2_igne_ari'], bosses: ['b2_kara_sancak', 'b2_zaman_yilani', 'b2_dusmus_savasci', 'b2_boyut_soytari'], final: 'b2_kadim_hukumdar',
    twist: { name: 'Kadim Lanet', mods: { enemyHp: 1.25, heroAtk: 1.1 } },
    names: ['Taç Arayıcıları', 'Dönüşüm Kanı', 'Kanatlı Elçiler', 'Konsey Muhafızları', 'Kaos Fırtınası', 'Kuşatılmış Taht', 'Hükümdarın Generalleri', 'Kadim Taht'] },
];

// archetypes: [key, difficulty 1..8, level offset vs. team, energy]
const ARCH = [
  { key: 'oncu', d: 1, off: -3, energy: 6, tag: 'Öncü Saldırısı' },
  { key: 'sinif', d: 2, off: -1, energy: 7, tag: 'Sınıf Görevi' },
  { key: 'ucan', d: 3, off: 0, energy: 8, tag: 'Uçan Düşmanlar' },
  { key: 'kusatma', d: 4, off: 1, energy: 8, tag: 'Zamana Karşı' },
  { key: 'firtina', d: 5, off: 2, energy: 9, tag: 'Elementel Fırtına' },
  { key: 'hayatta', d: 6, off: 3, energy: 9, tag: 'Hayatta Kal' },
  { key: 'boss_akini', d: 7, off: 2, energy: 10, tag: 'Boss Akını' },
  { key: 'final', d: 8, off: 5, energy: 12, tag: 'Etkinlik Finali' },
];

const MOD_TEXT = { enemyHp: 'Düşman canı', enemyAtk: 'Düşman saldırısı', enemyDef: 'Düşman savunması', enemySpd: 'Düşman hızı', heroHp: 'Kahraman canı', heroAtk: 'Kahraman saldırısı' };
/** Turkish chips for a modifiers object: ['Düşman canı +25%', ...] */
export function describeMods(mods) {
  const out = [];
  for (const [k, v] of Object.entries(mods || {})) {
    if (!MOD_TEXT[k] || typeof v !== 'number' || v === 1) continue;
    const pct = Math.round((v - 1) * 100);
    out.push(`${MOD_TEXT[k]} ${pct > 0 ? '+' : ''}${pct}%`);
  }
  return out;
}

const W = (id, count, extra) => ({ id, count: clamp(count | 0, 1, 8), ...(extra || {}) });
function buildMission(ev, a, idx) {
  const mid = `${ev.id}_m${idx + 1}`;
  const arena = ev.arenas[idx % ev.arenas.length];
  const m = { id: mid, eventId: ev.id, idx, key: a.key, name: ev.names[idx], d: a.d, levelOffset: a.off, energy: a.energy, tags: [a.tag], arena };
  const [m1, m2, m3 = m1, m4 = m2] = ev.minions; const [e1, e2, e3 = e1] = ev.elites; const [f1, f2, f3 = f1] = ev.flyers;
  const ex = ev.twist.extra || 0;
  let mods = {}, waves, objective = 'kill', timeLimit = 0;
  switch (a.key) {
    case 'oncu':
      waves = [{ enemies: [W(m1, 4 + ex)] }, { enemies: [W(m2, 3 + ex), W(m1, 2)] }, { enemies: [W(m3, 3 + ex), W(e1, 1, { elite: true })] }];
      m.desc = `${ev.theme}: ilk dalgalar kapıda. Öncü birlikleri temizle ve hattı tut.`;
      m.stars3 = ['Görevi tamamla', '3 dalgayı hızlı bitir', 'Takımın canı yüksek kalsın'];
      break;
    case 'sinif':
      m.requires = { cls: ev.cls, all: true };
      m.tags = [`Sadece ${className(ev.cls)}`];
      mods = { heroAtk: 1.2, heroHp: 1.1 };
      waves = [{ enemies: [W(m2, 4 + ex), W(m1, 2)] }, { enemies: [W(m4, 4), W(e2, 1, { elite: true })] }, { enemies: [W(e1, 2, { elite: true }), W(m3, 3 + ex)] }];
      m.desc = `Takımın yalnızca ${className(ev.cls)} sınıfı kahramanlardan oluşmalı. Sınıf uyumu: kahramanlara +20% saldırı ve +10% can.`;
      m.stars3 = ['Görevi tamamla', 'Sınıf uyumuyla hızlı bitir', 'Hiç kahraman kaybetme'];
      break;
    case 'ucan':
      mods = { enemySpd: 1.15 };
      waves = [{ enemies: [W(f1, 5 + ex)] }, { enemies: [W(f2, 4), W(m1, 2)] }, { enemies: [W(f3, 4 + ex), W(f1, 3), W(e2, 1, { elite: true })] }];
      m.desc = 'Gökyüzü sürüsü tepende. Uçan düşmanlar hızlı dalış yapar: zıpla, hava kombosu kur ve uçabilen kahramanlarla yüksel.';
      m.stars3 = ['Görevi tamamla', 'Sürüyü çabuk dağıt', 'Takımın canı yüksek kalsın'];
      break;
    case 'kusatma':
      mods = { ...ev.twist.mods };
      timeLimit = 150;
      m.tags = [a.tag, ev.twist.name];
      waves = [{ enemies: [W(e1, 2, { elite: true }), W(m1, 3 + ex)] }, { enemies: [W(e2, 2, { elite: true }), W(m2, 3)] }, { enemies: [W(e3, 3, { elite: true }), W(m4, 2 + ex)] }];
      m.desc = `${ev.twist.name}: seçkin birlikler mevzi kurdu. 150 saniye dolmadan üç dalgayı da bitir.`;
      m.stars3 = ['150 sn içinde bitir', 'Hızlı bitir', 'Takımın canı yüksek kalsın'];
      break;
    case 'firtina':
      m.storm = { elements: [...ev.storm], interval: 2.6, radius: 2.8, power: 0.9, heroChance: 0.3 };
      m.tags = [a.tag, ev.storm.map(e => EL_TR[e] || e).join(' · ')];
      // wave 1 = heralds; once they fall the storm breaks out and waves 2..4 come through config.onWave (built in missionConfig)
      waves = [{ enemies: [W(m1, 3)] }];
      m.stormWaves = [{ enemies: [W(m2, 4 + ex), W(m3, 2)] }, { enemies: [W(f1, 3), W(m1, 3 + ex)] }, { enemies: [W(e1, 2, { elite: true }), W(m4, 3 + ex)] }];
      m.desc = `Öncüler düşünce ${ev.storm.map(e => EL_TR[e] || e).join(', ')} fırtınası kopar: işaretli alanlara yıldırımlar düşer. Düşmanları alanlara çek, elementel tepkileri kullan; kendin de çarpılabilirsin!`;
      m.stars3 = ['Fırtınadan sağ çık', 'Hızlı bitir', 'Takımın canı yüksek kalsın'];
      break;
    case 'hayatta':
      objective = 'survive'; timeLimit = 100;
      mods = { enemyHp: 0.8 };
      waves = [{ enemies: [W(m1, 5 + ex), W(f1, 2)] }, { enemies: [W(m2, 5 + ex), W(e1, 1, { elite: true })] }];
      m.desc = '100 saniye boyunca ayakta kal. Dalgalar bitmez, her yeni dalga biraz daha güçlüdür.';
      m.stars3 = ['100 saniye hayatta kal', 'Bolca düşman devir', 'Takımın canı yüksek kalsın'];
      break;
    case 'boss_akini': {
      mods = { enemyHp: 0.7, enemyAtk: 0.9 };
      const bs = ev.bosses.slice(0, 3);
      waves = bs.map((b, i) => ({ enemies: [W(i === 2 ? e1 : m1, 2)], boss: { id: b } }));
      m.bosses = bs;
      m.desc = `Arka arkaya ${bs.length} boss! Aralarda nefes yok; can yenilenmez. Boss akınında patronların canı %30 düşürüldü.`;
      m.stars3 = ['Tüm bossları yen', 'Hızlı bitir', 'Takımın canı yüksek kalsın'];
      break;
    }
    case 'final':
      mods = { enemyHp: 1.3, enemyAtk: 1.15 };
      waves = [{ enemies: [W(e1, 2, { elite: true }), W(e2, 1, { elite: true }), W(m1, 3)] }, { enemies: [W(m2, 2), W(f1, 2)], boss: { id: ev.final } }];
      m.bosses = [ev.final];
      m.desc = `${ev.name} finali. ${bossName(ev.final)} bütün gücüyle karşında: güçlendirilmiş boss (+30% can, +15% saldırı).`;
      m.stars3 = ['Etkinlik bossunu yen', 'Hızlı bitir', 'Takımın canı yüksek kalsın'];
      break;
  }
  m.modifiers = mods; m.waves = waves; m.objective = objective; m.timeLimit = timeLimit;
  for (const t of describeMods(a.key === 'sinif' ? {} : mods)) if (!m.tags.includes(t)) m.tags.push(t);
  return m;
}
function enemyName(id) { return safe(() => En.enemyDef?.(id)?.name || En.ALL_ENEMIES?.[id]?.name || En.ENEMIES?.[id]?.name, null) || null; }
function bossName(id) { return enemyName(id) || 'Etkinlik Bossu'; }
const ARENA_TR = { sehir: 'Gece Metropolü', ussu: 'Teknoloji Üssü', buzul: 'Buzul', volkan: 'Volkan', uzay: 'Uzay İstasyonu', orman: 'Kristal Orman', zaman: 'Zaman Tapınağı',
  hiclik: 'Kozmik Boşluk', kule: 'Sonsuz Kule', arena: 'Gladyatör Arenası', gemi: 'Uzay Gemisi Güvertesi', lab: 'Gizli Laboratuvar', harabe: 'Yıkılmış Şehir',
  gezegen: 'Yabancı Gezegen', tapinak: 'Antik Tapınak' };
export function arenaLabel(id) { const n = safe(() => AR.ALL_ARENAS?.[id]?.name, null); return n || ARENA_TR[id] || id; }

export const EVENTS = {};
export const EVENT_MISSION = {};
for (const ev of EVENT_DEFS) {
  const missions = ARCH.map((a, i) => buildMission(ev, a, i));
  EVENTS[ev.id] = { ...ev, missions, missionIds: missions.map(m => m.id) };
  for (const m of missions) EVENT_MISSION[m.id] = m;
}
export const EVENT_IDS = EVENT_DEFS.map(e => e.id);
export const EVENT_LIST = EVENT_IDS.map(id => EVENTS[id]);

// ------------------------------------------------------------------ rotation / state
export function currentEvent(t = now()) { const w = weekInfo(t); return EVENTS[EVENT_IDS[((w.serial % 8) + 8) % 8]]; }
export function eventTimeLeft(t = now()) { return Math.max(0, weekInfo(t).end - t); }
export function formatTimeLeft(ms) {
  const s = Math.max(0, Math.floor(ms / 1000)); const d = Math.floor(s / 86400), hh = Math.floor(s % 86400 / 3600), mm = Math.floor(s % 3600 / 60), ss = s % 60;
  const p = (n) => String(n).padStart(2, '0');
  return (d ? d + 'g ' : '') + `${p(hh)}:${p(mm)}:${p(ss)}`;
}
function freshEventState(w, ev) { return { week: w.key, serial: w.serial, evId: ev.id, cleared: {}, best: {}, plays: {}, bought: {}, login: { day: '', count: 0 }, totalTokens: 0 }; }
/** getS().events, rolled over to the current ISO week (computes last week's final rank reward on rollover). */
export function eventState(t = now()) {
  const S = getS();
  const w = weekInfo(t); const ev = currentEvent(t);
  let st = S.events;
  if (!st || typeof st !== 'object') st = S.events = freshEventState(w, ev);
  if (st.week !== w.key) {
    const old = st; const pending = old.pendingRank || null;
    st = S.events = freshEventState(w, ev);
    if (pending) st.pendingRank = pending; // unclaimed older reward stays
    const score = scoreOf(old);
    if (score > 0 && old.serial != null && old.evId) {
      const rank = rankFor(score, old.serial, 1); // final standings of that week
      st.pendingRank = { week: old.week, evId: old.evId, rank, score, rewards: rankRewards(rank) };
    }
    saveSoon();
  }
  st.cleared ||= {}; st.best ||= {}; st.plays ||= {}; st.bought ||= {}; st.login ||= { day: '', count: 0 };
  return st;
}
const scoreOf = (st) => Object.values(st?.best || {}).reduce((a, v) => a + (v | 0), 0);
export function myScore() { return scoreOf(eventState()); }
export function missionStars(mid) { return eventState().cleared[mid] || 0; }
export function missionBest(mid) { return eventState().best[mid] || 0; }

// ------------------------------------------------------------------ inventory helpers (token / ticket stored as items)
function inv() { const S = getS(); S.inventory ||= { items: {}, gear: [] }; S.inventory.items ||= {}; return S.inventory.items; }
export function tokens() { return inv()[TOKEN_ID] || 0; }
export function ticketCount() { return inv()[TICKET_ID] || 0; }
function addRawItem(id, n) { n = Math.floor(n); if (!n) return; const it = inv(); it[id] = Math.max(0, (it[id] || 0) + n); if (!it[id]) delete it[id]; emit('inventory'); emit('currency'); saveSoon(); }
export function addTokens(n) { n = Math.floor(n || 0); if (n <= 0) return tokens(); addRawItem(TOKEN_ID, n); const st = eventState(); st.totalTokens = (st.totalTokens || 0) + n; return tokens(); }
function spendTokens(n) { if (tokens() < n) return false; addRawItem(TOKEN_ID, -n); return true; }
const RAW_ITEMS = new Set([TOKEN_ID, TICKET_ID]);
/** Grant rewards: progression.grant for the normal part; tokens/tickets are written straight into inventory. Returns display rewards. */
function grantAll(rw) {
  if (!rw) return null;
  const items = { ...(rw.items || {}) }; const raw = {};
  for (const id of Object.keys(items)) if (RAW_ITEMS.has(id) && !P.ITEMS?.[id]) { raw[id] = items[id]; delete items[id]; }
  if (items[TOKEN_ID]) { raw[TOKEN_ID] = (raw[TOKEN_ID] || 0) + items[TOKEN_ID]; delete items[TOKEN_ID]; } // always through addTokens (weekly total)
  const base = { ...rw, items }; if (!Object.keys(items).length) delete base.items;
  let out = safe(() => P.grant?.(base), null) || { ...base };
  if (raw[TOKEN_ID]) addTokens(raw[TOKEN_ID]);
  if (raw[TICKET_ID]) addRawItem(TICKET_ID, raw[TICKET_ID]);
  if (Object.keys(raw).length) out = { ...out, items: { ...(out.items || {}), ...raw } };
  return out;
}

// ------------------------------------------------------------------ team level / mission config
function topHeroes() {
  const S = getS(); const ids = Object.keys(S.heroes || {}).filter(id => S.heroes[id]?.unlocked);
  return ids.sort((a, b) => (S.heroes[b].level || 1) - (S.heroes[a].level || 1)).slice(0, 3);
}
function teamLevel() { const S = getS(); const ids = topHeroes(); if (!ids.length) return 1; return ids.reduce((a, id) => a + (S.heroes[id].level || 1), 0) / ids.length; }
/** Enemy level of a mission: scales with your best heroes (85%) + archetype offset; min 1+idx, max 120. */
export function missionLevel(mid) {
  const m = EVENT_MISSION[mid]; if (!m) return 1;
  return clamp(Math.round(teamLevel() * 0.85) + m.levelOffset, 1 + m.idx, 120);
}
export function missionRecPower(mid) {
  const lv = missionLevel(mid); const st = clamp(1 + Math.floor(lv / 14), 1, 6), tier = lv > 60 ? 3 : lv > 50 ? 2 : 1;
  const p = safe(() => P.heroStatsAt?.('sancak', lv, st, tier)?.power, 0);
  const m = EVENT_MISSION[mid];
  return p ? Math.round(p * 3 * (0.7 + 0.05 * (m?.d || 1))) : 0;
}
/** Battle config for a mission (team is added by playEventMission). */
export function missionConfig(mid, level = missionLevel(mid)) {
  const m = EVENT_MISSION[mid]; if (!m) return null;
  const ev = EVENTS[m.eventId];
  const lvW = (w, i) => ({
    enemies: w.enemies.map(e => ({ ...e, level: level + (e.elite ? 1 : 0) + Math.floor(i / 2) })),
    ...(w.boss ? { boss: { id: w.boss.id, level: level + 2 } } : {}),
  });
  const cfg = {
    mode: 'event', eventId: m.eventId, missionId: m.id, title: `${ev.name} · ${m.name}`, arena: m.arena,
    waves: m.waves.map(lvW), enemyLevel: level, objective: m.objective === 'survive' ? 'survive' : (m.bosses ? 'boss' : 'kill'),
    modifiers: { ...m.modifiers },
  };
  if (m.timeLimit) cfg.timeLimit = m.timeLimit;
  if (m.storm) {
    const extra = m.stormWaves.map((w, i) => lvW(w, i + 1));
    let storm = null;
    cfg.storm = { ...m.storm };
    // battle.js hands ctx to onWave once the configured waves are cleared → start the storm then, feed the storm waves.
    cfg.onWave = (n, ctx) => {
      if (!storm && ctx) storm = startStorm(ctx, m.storm);
      return extra[n - 2] || null;
    };
  }
  return cfg;
}

// ------------------------------------------------------------------ elemental storm
/**
 * Elemental storm driven by battle time (pauses with the battle). Every `interval` s a circle is telegraphed on a random enemy
 * (or, with heroChance, on the player); 1.1 s later it strikes everything inside: enemies take power×atk elemental damage
 * credited to the player (elements.js applies the status/reactions via ctx.damage opts.element), heroes take a weaker hit.
 * Elements rotate so wet+lightning / fire+ice style reactions happen. Returns { update(), stop(), strikes }.
 */
export function createStorm(ctx, storm = {}) {
  const els = (storm.elements && storm.elements.length) ? storm.elements : ['lightning'];
  const interval = storm.interval || 2.6, radius = storm.radius || 2.8, power = storm.power || 0.9, heroChance = storm.heroChance ?? 0.3;
  const rnd = storm.rng || Math.random;
  const S = { t: interval * 0.4, k: 0, last: ctx?.time || 0, stopped: false, strikes: 0, announced: false };
  const alive = (u) => u && u.alive && !u.benched && !u.hidden;
  function detonate(pos, el) {
    if (S.stopped || !ctx || ctx.ended) return;
    S.strikes++;
    const hero = alive(ctx.player) ? ctx.player : (ctx.units || []).find(u => u.side === 'hero' && alive(u));
    const foes = (ctx.units || []).filter(u => u.side === 'enemy' && alive(u));
    const hit = safe(() => ctx.inRadius(pos, radius), null) || (ctx.units || []).filter(u => alive(u) && Math.hypot(u.pos.x - pos.x, u.pos.z - pos.z) <= radius + (u.radius || 0.5));
    for (const u of hit) {
      if (u.side === 'enemy' && hero) safe(() => ctx.damage(hero, u, power, { element: el, kind: 'skill', noHitstop: true, fx: EL_FX[el] || el }));
      else if (u.side === 'hero' && foes.length) safe(() => ctx.damage(foes[0], u, power * 0.45, { element: el, kind: 'skill', noHitstop: true }));
    }
    const col = EL_COLOR[el] || '#ffffff';
    safe(() => ctx.fx?.pillar?.(pos, { color: col, height: 9, radius: 0.7, life: 0.45 }));
    safe(() => ctx.fx?.byKey?.(EL_FX[el] || el, pos, { radius, color: col }));
    safe(() => ctx.fx?.ring?.(pos, { color: col, radius, life: 0.5, thickness: 0.35 }));
    safe(() => ctx.audio?.play?.(el === 'lightning' ? 'thunder' : el === 'ice' ? 'ice' : el === 'fire' ? 'fire' : 'explosion', { vol: 0.6 }));
    safe(() => ctx.shake?.(0.15));
  }
  function strike() {
    const el = els[S.k++ % els.length];
    const foes = (ctx.units || []).filter(u => u.side === 'enemy' && alive(u));
    const onHero = alive(ctx.player) && (rnd() < heroChance || !foes.length);
    const tgt = onHero ? ctx.player : foes[Math.floor(rnd() * foes.length)];
    if (!tgt || !tgt.pos) return;
    const pos = tgt.pos.clone ? tgt.pos.clone() : { ...tgt.pos };
    pos.x += (rnd() - 0.5) * 1.6; pos.z += (rnd() - 0.5) * 1.6; pos.y = 0;
    const tg = safe(() => ctx.telegraph?.({ shape: 'circle', pos, radius, time: 1.1, color: EL_COLOR[el] || '#ffffff' }), null);
    if (tg && typeof tg.then === 'function') tg.then(() => detonate(pos, el), () => {});
    else detonate(pos, el);
  }
  return {
    get strikes() { return S.strikes; },
    update() {
      if (S.stopped || !ctx) return;
      if (ctx.ended) { S.stopped = true; return; }
      const t = ctx.time || 0; const dt = Math.max(0, Math.min(0.25, t - S.last)); S.last = t;
      if (!S.announced) { S.announced = true; safe(() => ctx.hud?.bigText?.('ELEMENTEL FIRTINA', els.map(e => EL_TR[e] || e).join(' · '))); }
      S.t -= dt;
      if (S.t <= 0) { S.t += interval; strike(); }
    },
    stop() { S.stopped = true; },
  };
}
function startStorm(ctx, stormCfg) {
  const st = createStorm(ctx, stormCfg);
  let offF = null, offE = null;
  const stop = () => { st.stop(); try { offF?.(); } catch (e) { /* */ } try { offE?.(); } catch (e) { /* */ } };
  // battle-driven tick when available (pauses / slows with the battle, also works headless), else the render loop
  if (typeof ctx.onTick === 'function') offF = safe(() => ctx.onTick(() => { st.update(); if (ctx.ended) { stop(); return false; } }), null);
  if (typeof offF !== 'function') offF = safe(() => Rn.onFrame?.(() => { st.update(); if (ctx.ended) stop(); }), null);
  offE = on('battleEnd', stop);
  if (!offF && ctx.headless) ctx._eventStorm = st; // headless sims: caller may drive st.update()
  return st;
}

// ------------------------------------------------------------------ requirements / settle / play
function teamClass(id) { return heroDef(id)?.cls || null; }
export function ownedOfClass(cls) { const S = getS(); return Object.keys(S.heroes || {}).filter(id => S.heroes[id]?.unlocked && teamClass(id) === cls); }
/** '' if the mission can be started now, otherwise a Turkish reason. */
export function missionLock(mid) {
  const m = EVENT_MISSION[mid]; if (!m) return 'Görev bulunamadı.';
  if (m.eventId !== currentEvent().id) return 'Bu görev bu haftanın etkinliğinde değil.';
  // chain: the previous mission without a class requirement must be cleared (class missions never block the chain)
  const prev = EVENTS[m.eventId].missions.slice(0, m.idx).reverse().find(x => !x.requires);
  if (prev && !missionStars(prev.id)) return `Önce "${prev.name}" görevini tamamla.`;
  if (m.requires?.cls && !ownedOfClass(m.requires.cls).length) return `${className(m.requires.cls)} sınıfından açılmış kahramanın yok.`;
  return '';
}
function validateTeam(m, ids) {
  if (m.requires?.cls) { const bad = ids.filter(id => teamClass(id) !== m.requires.cls); if (bad.length) return `Bu görevde yalnızca ${className(m.requires.cls)} kahramanları savaşabilir (${bad.map(heroName).join(', ')} uygun değil).`; }
  return '';
}
/** Mission points: (150+60d) × stars × (0.75 + 0.5 × average hp left). */
export function missionPoints(mid, result) {
  const m = EVENT_MISSION[mid]; if (!m || !result?.win) return 0;
  const hp = (result.heroHpLeft || []).filter(v => Number.isFinite(v)); const avg = hp.length ? hp.reduce((a, v) => a + v, 0) / hp.length : 0.5;
  return Math.round((150 + 60 * m.d) * clamp(result.stars || 1, 1, 3) * (0.75 + 0.5 * clamp(avg, 0, 1)));
}
function featuredShardHeroes(ev) { return eventCostumes(ev.id).map(c => c.heroId).slice(0, 4); }
/** Rewards for a finished mission + bookkeeping (stars, best points). Grants them. */
export function settleEventMission(mid, result, rng = Math.random) {
  const m = EVENT_MISSION[mid]; if (!m) return { rewards: null, points: 0, tokens: 0, first: false };
  const st = eventState(); const ev = EVENTS[m.eventId];
  st.plays[mid] = (st.plays[mid] || 0) + 1;
  if (!result?.win) {
    const consolation = result && !result.quit && (result.kills || 0) > 0 ? 2 + m.d : 0;
    const rw = consolation ? grantAll({ items: { [TOKEN_ID]: consolation } }) : null;
    saveSoon(); emit('eventMission', { eventId: m.eventId, missionId: mid, win: false, stars: 0, points: 0 });
    return { rewards: rw, points: 0, tokens: consolation, first: false };
  }
  const stars = clamp(result.stars || 1, 1, 3);
  const first = !st.cleared[mid];
  st.cleared[mid] = Math.max(st.cleared[mid] || 0, stars);
  const points = missionPoints(mid, result);
  st.best[mid] = Math.max(st.best[mid] || 0, points);
  const tok = (12 + 4 * m.d + 6 * stars) * (first ? 2 : 1);
  const rw = { items: { [TOKEN_ID]: tok } };
  if (first) { rw.crystals = 20 + 10 * m.d; rw.gold = 1500 + 500 * m.d; rw.xp = 60 + 20 * m.d; }
  else { rw.gold = 500 + 150 * m.d; rw.xp = 30 + 10 * m.d; }
  if (m.key === 'final' && first) rw.items[TICKET_ID] = 1;
  const pool = featuredShardHeroes(ev);
  const guaranteed = m.key === 'boss_akini' || m.key === 'final';
  if (pool.length && (guaranteed || rng() < 0.3 + 0.05 * m.d)) {
    const hid = pool[Math.floor(rng() * pool.length)];
    rw.shards = { [hid]: 2 + Math.floor(m.d / 2) + (guaranteed ? 2 : 0) };
  }
  const granted = grantAll(rw);
  saveSoon();
  emit('eventMission', { eventId: m.eventId, missionId: mid, win: true, stars, points, first });
  return { rewards: granted, points, tokens: tok, first };
}

let playing = false;
/** Full run of an event mission. Resolves the battle Result, or null if it couldn't start / was cancelled. */
export async function playEventMission(mid) {
  const m = EVENT_MISSION[mid];
  if (!m) { toast('Görev bulunamadı.', { type: 'err' }); return null; }
  const lock = missionLock(mid);
  if (lock) { sfx('ui_error'); toast(lock, { type: 'err' }); return null; }
  if (playing) return null;
  const energy = () => safe(() => P.energyNow?.(), getS().energy ?? 0);
  if (energy() < m.energy) { sfx('ui_error'); toast(`Yetersiz enerji (${energy()}/${m.energy}).`, { type: 'err' }); return null; }
  if (typeof Meta.pickTeam !== 'function' || !hasDOM()) return null;
  const team = await Meta.pickTeam({ mode: 'event', title: m.name, max: 3, recommendedPower: missionRecPower(mid), startText: 'Savaş ▶' });
  if (!team || !team.length) return null;
  const err = validateTeam(m, team);
  if (err) { sfx('ui_error'); toast(err, { type: 'err', time: 3500 }); return null; }
  if (P.useEnergy && !P.useEnergy(m.energy)) { sfx('ui_error'); toast(safe(() => P.lastError?.(), '') || 'Yetersiz enerji.', { type: 'err' }); return null; }
  if (typeof Battle.startBattle !== 'function') { toast('Savaş modülü yüklenemedi', { type: 'err' }); return null; }
  playing = true;
  let result;
  document.body.classList.add('nl-battle');
  try { result = await Battle.startBattle({ ...missionConfig(mid), team }); }
  catch (e) { console.error('[events] battle failed', e); result = { win: false, quit: true, stars: 0, time: 0, kills: 0, damageDealt: 0, bossDamage: 0, heroHpLeft: [] }; }
  finally { document.body.classList.remove('nl-battle'); playing = false; }
  result ||= { win: false, quit: true };
  const s = settleEventMission(mid, result);
  try { save(); } catch (e) { /* */ }
  let choice = 'home';
  const next = EVENTS[m.eventId].missions[m.idx + 1];
  if (typeof Meta.showResults === 'function') {
    choice = await Meta.showResults(result, s.rewards, {
      retry: true, next: result.win && next ? 'Sonraki Görev ▶' : false,
      title: result.win ? `${m.name} · ${fmt(s.points)} puan${s.first ? ' · İlk zafer!' : ''}` : m.name,
    });
  }
  if (choice === 'retry') return playEventMission(mid);
  safe(() => Shell.go?.('events', { tab: 'missions' }, { replace: true }));
  if (choice === 'next' && next) return playEventMission(next.id);
  return result;
}

// ------------------------------------------------------------------ daily event login bonus
function bonusFor(day) {
  const rw = { items: { [TOKEN_ID]: day >= 7 ? 100 : 20 + 10 * day }, gold: 800 + 200 * day };
  if (day === 4) rw.items.bio_cip = 10;
  if (day >= 7) rw.items[TICKET_ID] = 1;
  return rw;
}
/** { available, day (1..7 — the day you'd claim), claimed (days so far this week), rewards } */
export function dailyBonus(t = now()) {
  const st = eventState(t); const today = dayKey(t);
  const available = st.login.day !== today && st.login.count < 7;
  const day = Math.min(7, st.login.count + (available ? 1 : 0)) || 1;
  return { available, day, claimed: st.login.count, rewards: bonusFor(day) };
}
export function claimDailyBonus(t = now()) {
  const b = dailyBonus(t); if (!b.available) return null;
  const st = eventState(t); st.login.day = dayKey(t); st.login.count = b.day;
  const rw = grantAll(b.rewards);
  saveSoon(); emit('eventDaily', { day: b.day });
  return rw;
}

// ------------------------------------------------------------------ shop
const costumeCache = new Map();
/** 'etkinlik' tier costumes whose unlock.event === evId, for a deterministic sample of heroes (hand-made matches + generated sample). */
export function eventCostumes(evId = currentEvent().id, t = now()) {
  const w = weekInfo(t); const key = evId + '|' + w.serial;
  if (costumeCache.has(key)) return costumeCache.get(key);
  const k = EVENT_IDS.indexOf(evId) + 1; const out = [];
  if (k <= 0) return out;
  const look = (id) => {
    const h = heroDef(id); if (!h) return;
    const c = safe(() => (h.costumes || []).find(x => x.tier === 'etkinlik' && x.unlock?.event === evId), null);
    if (c) out.push({ heroId: id, costumeId: c.id, name: c.name, desc: c.desc, rarity: h.rarity || 3, gen: !!h.gen });
  };
  // hand-made heroes first (players own them), at most 3 per week, rotated
  const hand = (HD.HERO_LIST || []).filter(h => !h.gen).map(h => h.id);
  const rnd = seeded(hashStr(key));
  const handOrder = hand.map(id => [id, rnd()]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
  for (const id of handOrder) { if (out.length >= 3) break; look(id); }
  // generated: generator assigns event (i-1)%8 → g(k + 8j); sample 5, spread over rarities
  const gen = []; for (let j = 0; j < 250; j++) { const i = k + 8 * j; if (i > 2000) break; gen.push('g' + String(i).padStart(4, '0')); }
  const byR = {};
  for (const id of gen) { const r = heroDef(id)?.rarity || 1; (byR[r] ||= []).push(id); }
  const wantR = [6, 5, 4, 3, 2];
  for (const r of wantR) { const list = byR[r] || byR[r - 1] || []; if (list.length) look(list[Math.floor(rnd() * list.length)]); }
  const uniq = []; const seen = new Set();
  for (const c of out) if (!seen.has(c.heroId)) { seen.add(c.heroId); uniq.push(c); }
  costumeCache.set(key, uniq);
  return uniq;
}
const ITEM_OFFERS = [
  { item: TICKET_ID, n: 1, price: 160, stock: 5, name: 'Çağrı Bileti', icon: '🎟️', desc: 'Çağrı Kapısı\'nda kristal harcamadan bir çağrı yapar.' },
  { item: 'bio_cip', n: 10, price: 40, stock: 10 },
  { item: 'beceri_kitabi', n: 3, price: 60, stock: 6 },
  { item: 'kristal_toz', n: 10, price: 50, stock: 5 },
  { item: 'enerji_icecegi', n: 1, price: 70, stock: 3 },
  { item: 'tier_cekirdek', n: 1, price: 220, stock: 2 },
  { item: 'sandik_kozmik', n: 1, price: 300, stock: 1 },
  { crystals: 100, price: 150, stock: 3, name: '100 Kristal', icon: '💎', desc: 'Etkinlik jetonlarını kristale çevir.' },
];
function costumePrice(c) { return c.gen ? 300 + 100 * clamp(c.rarity, 1, 6) : 650; }
/**
 * Shop entries for the event: { id, kind:'costume'|'shards'|'item'|'crystals', name, desc, icon?, heroId?, costumeId?, price, stock, bought, left, owned?, give }
 * Stock resets weekly; costumes are permanent (stock 1, "owned" once bought).
 */
export function eventShop(evId = currentEvent().id) {
  const st = eventState(); const out = [];
  for (const c of eventCostumes(evId)) {
    const id = `c:${c.heroId}`;
    const owned = safe(() => P.ownsCostume?.(c.heroId, c.costumeId), false) || !!getS().heroes?.[c.heroId]?.costumes?.includes(c.costumeId);
    out.push({ id, kind: 'costume', heroId: c.heroId, costumeId: c.costumeId, name: c.name, desc: `${heroName(c.heroId)} · Özel Etkinlik kostümü. ${c.desc || ''}`.trim(),
      price: costumePrice(c), stock: 1, bought: owned ? 1 : 0, left: owned ? 0 : 1, owned, rarity: c.rarity });
  }
  for (const hid of featuredShardHeroes(EVENTS[evId] || currentEvent())) {
    const r = heroDef(hid)?.rarity || 3; const id = `s:${hid}`; const stock = 6; const b = st.bought[id] || 0;
    out.push({ id, kind: 'shards', heroId: hid, name: `${heroName(hid)} Parçası ×5`, desc: 'Kahramanı açmak ya da yıldızını yükseltmek için 5 parça.',
      price: 40 + 15 * r, stock, bought: b, left: Math.max(0, stock - b), give: { shards: { [hid]: 5 } } });
  }
  for (const o of ITEM_OFFERS) {
    if (o.item && o.item !== TICKET_ID && !P.ITEMS?.[o.item]) continue;
    const id = o.item ? `i:${o.item}` : 'k:kristal'; const b = st.bought[id] || 0; const def = o.item ? P.ITEMS?.[o.item] : null;
    out.push({ id, kind: o.item ? 'item' : 'crystals', item: o.item || null, name: o.name || `${def?.name || o.item} ×${o.n}`, desc: o.desc || def?.desc || '',
      icon: o.icon || def?.icon || '', price: o.price, stock: o.stock, bought: b, left: Math.max(0, o.stock - b),
      give: o.item ? { items: { [o.item]: o.n } } : { crystals: o.crystals } });
  }
  return out;
}
/** Buy a shop entry with event tokens. → { ok, reason?, rewards? } */
export function buyEventItem(entryId) {
  const e = eventShop().find(x => x.id === entryId);
  if (!e) return { ok: false, reason: 'Bu ürün bu haftanın mağazasında yok.' };
  if (e.left <= 0) return { ok: false, reason: e.kind === 'costume' ? 'Bu kostüme zaten sahipsin.' : 'Stok tükendi. Yeni hafta yenilenir.' };
  if (tokens() < e.price) return { ok: false, reason: `Yetersiz etkinlik jetonu (${tokens()}/${e.price}).` };
  if (!spendTokens(e.price)) return { ok: false, reason: 'Jeton harcanamadı.' };
  let rewards;
  if (e.kind === 'costume') {
    const h = safe(() => P.ensureHero?.(e.heroId), null) || ((getS().heroes ||= {})[e.heroId] ||= { unlocked: false, shards: 0, level: 1, xp: 0, stars: 1, tier: 1, skills: [1, 1, 1, 1], costume: 'base', costumes: ['base'], gear: {} });
    h.costumes ||= ['base'];
    if (!h.costumes.includes(e.costumeId)) h.costumes.push(e.costumeId);
    emit('heroChanged', { id: e.heroId }); emit('costumeUnlocked', { heroId: e.heroId, costumeId: e.costumeId, source: 'event' });
    rewards = {};
  } else rewards = grantAll(e.give);
  const st = eventState(); st.bought[e.id] = (st.bought[e.id] || 0) + 1;
  saveSoon(); emit('eventShopBuy', { id: e.id, kind: e.kind });
  return { ok: true, rewards, entry: e };
}

// ------------------------------------------------------------------ leaderboard vs AI
const AI_NAMES = ['Yüzbaşı Atlas', 'Kara Doğan', 'Nebula Tunç', 'Mira Sancaktar', 'Kuzgun Efe', 'Zümrüt Lale', 'Komutan Bora', 'Ayaz Kılıç', 'Selin Yıldırım', 'Demir Ozan',
  'Pusula Deniz', 'Kor Alp', 'Lacivert Ada', 'Tufan Reis', 'Gümüş Elif', 'Şimşek Can', 'Yaprak Nil', 'Kuyruklu Arda', 'Galaksi Ece', 'Usta Toprak'];
/** Final (end of week) scores of the 20 AI commanders for week serial. */
function aiFinals(serial) {
  const r = seeded(hashStr('evlb|' + serial));
  return AI_NAMES.map((name, i) => {
    const base = 14500 - i * 640;           // 14.5k … ~2.3k
    const target = Math.round(base * (0.85 + r() * 0.3));
    const curve = 0.7 + r() * 0.8;          // some rush early, some late
    return { name, target, curve };
  });
}
function aiScoreAt(a, frac) { const f = clamp(frac, 0, 1); return Math.round(a.target * Math.pow(f, a.curve)); }
function weekFrac(serial, t) {
  const w = weekInfo(t);
  if (serial < w.serial) return 1;
  const hours = Math.floor((t - w.start) / 3600000); // grows hour by hour
  return clamp(hours / 168, 0, 1);
}
function rankFor(score, serial, frac) { const ais = aiFinals(serial); return 1 + ais.filter(a => aiScoreAt(a, frac) > score).length; }
/** 21 rows (20 AI + you), sorted by score. */
export function leaderboard(t = now()) {
  const st = eventState(t); const frac = weekFrac(st.serial, t);
  const rows = aiFinals(st.serial).map(a => ({ name: a.name, score: aiScoreAt(a, frac), me: false }));
  rows.push({ name: getS().name || 'Komutan', score: scoreOf(st), me: true });
  rows.sort((a, b) => b.score - a.score || (a.me ? -1 : b.me ? 1 : 0));
  rows.forEach((r, i) => { r.rank = i + 1; });
  return rows;
}
export function myRank(t = now()) { return leaderboard(t).find(r => r.me)?.rank || 21; }
export const RANK_REWARDS = [
  { max: 1, name: '1.', rewards: { crystals: 300, items: { [TICKET_ID]: 3, [TOKEN_ID]: 200 } } },
  { max: 3, name: '2-3.', rewards: { crystals: 200, items: { [TICKET_ID]: 2, [TOKEN_ID]: 150 } } },
  { max: 10, name: '4-10.', rewards: { crystals: 120, items: { [TICKET_ID]: 1, [TOKEN_ID]: 100 } } },
  { max: 21, name: '11-21.', rewards: { crystals: 50, items: { [TOKEN_ID]: 50 } } },
];
function rankRewards(rank) { const t = RANK_REWARDS.find(r => rank <= r.max) || RANK_REWARDS[RANK_REWARDS.length - 1]; return JSON.parse(JSON.stringify(t.rewards)); }
/** Claim last week's final-rank reward (set on rollover when you scored). */
export function claimRankReward() {
  const st = eventState(); const p = st.pendingRank; if (!p) return null;
  delete st.pendingRank;
  const rw = grantAll(p.rewards);
  saveSoon(); emit('eventRankReward', { rank: p.rank, week: p.week });
  return rw;
}

// ================================================================== SCREEN
export const CSS = `
.nle{position:absolute;inset:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;padding:calc(var(--nl-top,54px) + 8px) calc(12px + var(--nl-sr,0px)) calc(18px + var(--nl-sb,0px)) calc(12px + var(--nl-sl,0px));
  color:var(--nl-text,#eaf4ff);font-family:var(--nl-body,system-ui,sans-serif);background:linear-gradient(180deg,rgba(3,6,14,.55),rgba(3,6,14,.85))}
body.nl-battle .nle{visibility:hidden}
.nle *{box-sizing:border-box}
.nle-ban{position:relative;overflow:hidden;padding:16px 16px 14px;margin-bottom:10px;background:linear-gradient(120deg,var(--ea) -40%,var(--eb) 55%,#05070f);
  clip-path:polygon(16px 0,100% 0,100% calc(100% - 16px),calc(100% - 16px) 100%,0 100%,0 16px);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ea) 60%,transparent)}
.nle-ban:before{content:'';position:absolute;inset:-40%;background:radial-gradient(circle at 80% 20%,color-mix(in srgb,var(--eg) 35%,transparent),transparent 45%);animation:nleGlow 6s ease-in-out infinite alternate;pointer-events:none}
@keyframes nleGlow{from{transform:translate(0,0)}to{transform:translate(-8%,6%)}}
.nle-ban .ic{font-size:44px;line-height:1;filter:drop-shadow(0 0 10px var(--eg))}
.nle-ban h1{margin:0;font:800 clamp(22px,4.4vw,34px)/1 var(--nl-font,sans-serif);letter-spacing:.05em;text-transform:uppercase;text-shadow:0 0 16px var(--ea)}
.nle-ban .th{color:var(--eg);font-weight:700;letter-spacing:.12em;font-size:12px;text-transform:uppercase;margin-top:4px}
.nle-ban p{margin:8px 0 0;max-width:720px;font-size:14px;line-height:1.4;color:#d8e6f7}
.nle-row{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.nle-sp{flex:1}
.nle-chip{display:inline-flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;background:rgba(0,0,0,.35);font-weight:800;font-size:13px;white-space:nowrap;box-shadow:inset 0 0 0 1px rgba(255,255,255,.12)}
.nle-chip.tk{color:#ffe08a}.nle-chip.cd{color:#9ff0ff;font-variant-numeric:tabular-nums}.nle-chip.rd{color:#ffb3ba}.nle-chip.ok{color:#a7f3c0}
.nle-tabs{display:flex;gap:6px;margin:6px 0 10px}
.nle-tab{flex:1;min-height:46px;border:0;cursor:pointer;color:var(--nl-text,#eaf4ff);font:800 15px var(--nl-font,sans-serif);letter-spacing:.06em;text-transform:uppercase;background:rgba(16,28,54,.85);
  clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);box-shadow:inset 0 0 0 1px rgba(80,200,255,.3)}
.nle-tab.on{background:linear-gradient(180deg,color-mix(in srgb,var(--ea) 55%,#0b1428),#0b1428);box-shadow:inset 0 0 0 1px var(--ea)}
.nle-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:10px}
.nle-card{position:relative;padding:12px;background:linear-gradient(160deg,rgba(16,30,58,.92),rgba(7,13,28,.92));clip-path:polygon(12px 0,100% 0,100% calc(100% - 12px),calc(100% - 12px) 100%,0 100%,0 12px);
  box-shadow:inset 0 0 0 1px rgba(80,200,255,.3);display:flex;flex-direction:column;gap:7px;min-width:0}
.nle-card.done{box-shadow:inset 0 0 0 1px rgba(255,201,74,.55)}.nle-card.lock{filter:saturate(.35) brightness(.8)}
.nle-card h3{margin:0;font:800 17px/1.1 var(--nl-font,sans-serif);letter-spacing:.04em;text-transform:uppercase}
.nle-num{font:800 12px var(--nl-font,sans-serif);color:var(--eg);letter-spacing:.1em}
.nle-tag{display:inline-block;padding:2px 8px;border-radius:4px;background:rgba(255,255,255,.08);font-size:11px;font-weight:800;letter-spacing:.03em}
.nle-tag.cl{background:color-mix(in srgb,var(--ea) 30%,transparent);color:#fff}
.nle-desc{font-size:13px;line-height:1.35;color:#c9d7ea}
.nle-dim{font-size:12px;color:var(--nl-dim,#8aa0bf)}
.nle-stars{color:#ffc94a;font-size:16px;letter-spacing:2px;text-shadow:0 0 6px rgba(255,201,74,.6)}.nle-stars .off{color:#3a4660;text-shadow:none}
.nle-ens{display:flex;gap:5px;flex-wrap:wrap}
.nle-en{width:34px;height:34px;border-radius:5px;overflow:hidden;background:#0b1428;box-shadow:inset 0 0 0 1px rgba(80,200,255,.3);display:flex;align-items:center;justify-content:center;font-size:11px}
.nle-en.boss{box-shadow:inset 0 0 0 2px #ff4d5e}.nle-en img,.nle-en svg,.nle-art img,.nle-art svg{width:100%;height:100%;display:block;object-fit:cover}
.nle-btn{--c:#38e1ff;display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;min-width:44px;padding:8px 16px;border:0;cursor:pointer;color:#021018;
  font:800 15px/1 var(--nl-font,sans-serif);letter-spacing:.06em;text-transform:uppercase;background:linear-gradient(180deg,#43e8ff,#0b9fd6);
  clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);touch-action:manipulation;transition:transform .08s,filter .15s}
.nle-btn:active{transform:scale(.96)}.nle-btn.gold{background:linear-gradient(180deg,#ffe08a,#e59a12);color:#1d1100}
.nle-btn.ghost{background:rgba(255,255,255,.06);color:var(--nl-text,#eaf4ff);box-shadow:inset 0 0 0 1px rgba(138,160,191,.5)}
.nle-btn.small{min-height:38px;padding:6px 12px;font-size:13px}.nle-btn[disabled]{filter:grayscale(1) brightness(.6);cursor:not-allowed}
.nle-btn.pulse{animation:nlePulse 1.4s ease-in-out infinite}@keyframes nlePulse{50%{filter:brightness(1.3);transform:scale(1.03)}}
.nle-art{width:64px;height:64px;flex:none;border-radius:6px;overflow:hidden;background:#0b1428;box-shadow:inset 0 0 0 1px rgba(255,201,74,.4);display:flex;align-items:center;justify-content:center;font-size:30px}
.nle-sec{margin:14px 0 8px;font:800 14px var(--nl-font,sans-serif);letter-spacing:.14em;text-transform:uppercase;color:var(--eg)}
.nle-shop{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
.nle-shop .nle-card{flex-direction:row;align-items:center;gap:10px}
.nle-lb{display:flex;flex-direction:column;gap:4px;max-width:720px}
.nle-lr{display:flex;align-items:center;gap:10px;padding:8px 12px;background:rgba(16,28,54,.75);clip-path:polygon(8px 0,100% 0,100% calc(100% - 8px),calc(100% - 8px) 100%,0 100%,0 8px)}
.nle-lr.me{background:linear-gradient(90deg,color-mix(in srgb,var(--ea) 45%,#0b1428),rgba(16,28,54,.85));box-shadow:inset 0 0 0 1px var(--ea)}
.nle-lr .rk{width:34px;font:800 18px var(--nl-font,sans-serif);text-align:center;color:#9fb4d0}.nle-lr.top .rk{color:#ffc94a}
.nle-lr .nm{flex:1;font-weight:800;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nle-lr .sc{font:800 16px var(--nl-font,sans-serif);font-variant-numeric:tabular-nums}
.nle-pend{margin:0 0 10px;padding:10px 14px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:rgba(255,201,74,.12);box-shadow:inset 0 0 0 1px rgba(255,201,74,.55);
  clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px)}
@media (max-width:560px){.nle-grid{grid-template-columns:1fr}.nle-ban .ic{font-size:34px}}
`;

function artHTML(s) { if (!s) return ''; s = String(s); return s.trim().startsWith('<') ? s : `<img src="${esc(s)}" alt="" draggable="false">`; }
function starsNode(h, n) { return h('span', { class: 'nle-stars', html: [0, 1, 2].map(i => i < n ? '★' : '<span class="off">★</span>').join('') }); }
function rewardText(rw) {
  const out = [];
  if (rw.items?.[TOKEN_ID]) out.push(`${rw.items[TOKEN_ID]} jeton`);
  if (rw.gold) out.push(`${fmt(rw.gold)} altın`);
  if (rw.crystals) out.push(`${rw.crystals} kristal`);
  if (rw.items?.[TICKET_ID]) out.push(`${rw.items[TICKET_ID]} Çağrı Bileti`);
  for (const [id, n] of Object.entries(rw.items || {})) if (id !== TOKEN_ID && id !== TICKET_ID) out.push(`${n} ${P.ITEMS?.[id]?.name || id}`);
  return out.join(' · ');
}

const view = { root: null, tab: 'missions', timer: null, offs: [], week: '' };
function mountEvents(container, params = {}) {
  const { h, injectCSS } = Dom;
  injectCSS?.(CSS);
  view.tab = params.tab || view.tab || 'missions';
  view.root = h('div', { class: 'nle' });
  container.appendChild(view.root);
  render();
  view.timer = setInterval(tick, 1000);
  view.offs = [on('inventory', () => render()), on('currency', () => updateTokens())];
}
function unmountEvents() { clearInterval(view.timer); view.timer = null; for (const f of view.offs) safe(f); view.offs = []; view.root = null; }
function tick() {
  if (!view.root) return;
  if (weekInfo().key !== view.week) { render(); return; }
  const cd = view.root.querySelector('.nle-chip.cd b'); if (cd) cd.textContent = formatTimeLeft(eventTimeLeft());
  if (view.tab === 'lb' && new Date().getMinutes() === 0 && new Date().getSeconds() === 0) render();
}
function updateTokens() { const el = view.root?.querySelector('.nle-chip.tk b'); if (el) el.textContent = fmt(tokens()); }

function render() {
  if (!view.root) return;
  const { h } = Dom;
  const st = eventState(); const ev = currentEvent(); view.week = st.week;
  const root = view.root; const scroll = root.scrollTop;
  root.style.cssText = `--ea:${ev.colors.a};--eb:${ev.colors.b};--eg:${ev.colors.glow}`;
  const bonus = dailyBonus();
  const banner = h('div', { class: 'nle-ban' },
    h('div', { class: 'nle-row', style: 'position:relative;align-items:flex-start' },
      h('div', { class: 'ic' }, ev.icon),
      h('div', { style: 'flex:1;min-width:0' }, h('h1', null, ev.name), h('div', { class: 'th' }, `Haftalık Etkinlik · ${ev.theme}`), h('p', null, ev.desc))),
    h('div', { class: 'nle-row', style: 'position:relative;margin-top:10px' },
      h('span', { class: 'nle-chip cd' }, '⏱ Bitişe ', h('b', null, formatTimeLeft(eventTimeLeft()))),
      h('span', { class: 'nle-chip tk', title: 'Etkinlik Jetonu' }, '🪙 ', h('b', null, fmt(tokens())), ' jeton'),
      h('span', { class: 'nle-chip' }, '🎟️ ', String(ticketCount()), ' bilet'),
      h('span', { class: 'nle-chip ok' }, `🏆 ${fmt(scoreOf(st))} puan · ${myRank()}. sıra`),
      h('span', { class: 'nle-sp' }),
      bonus.available
        ? h('button', { class: 'nle-btn gold small pulse', onclick: async () => { const rw = claimDailyBonus(); if (rw) { sfx('reward'); await Shell.rewardPopup?.(rw, { title: `Etkinlik Girişi · ${bonus.day}. Gün` }); } render(); } }, `Günlük Bonus (${bonus.day}/7)`)
        : h('span', { class: 'nle-chip' }, `Günlük bonus alındı (${bonus.claimed}/7)`)));
  const kids = [banner];
  if (st.pendingRank) {
    const p = st.pendingRank;
    kids.push(h('div', { class: 'nle-pend' }, h('b', null, `Geçen haftanın sıralaması: ${p.rank}. sıra (${fmt(p.score)} puan)`), h('span', { class: 'nle-dim' }, rewardText(p.rewards)), h('span', { class: 'nle-sp' }),
      h('button', { class: 'nle-btn gold small', onclick: async () => { const rw = claimRankReward(); if (rw) await Shell.rewardPopup?.(rw, { title: 'Sıralama Ödülü' }); render(); } }, 'Ödülü Al')));
  }
  const tab = (id, label) => h('button', { class: 'nle-tab' + (view.tab === id ? ' on' : ''), onclick: () => { sfx('ui_click'); view.tab = id; render(); } }, label);
  kids.push(h('div', { class: 'nle-tabs' }, tab('missions', 'Görevler'), tab('shop', 'Mağaza'), tab('lb', 'Sıralama')));
  kids.push(view.tab === 'shop' ? renderShop(ev) : view.tab === 'lb' ? renderBoard() : renderMissions(ev));
  root.replaceChildren(...kids);
  root.scrollTop = scroll;
}

function renderMissions(ev) {
  const { h } = Dom;
  return h('div', { class: 'nle-grid' }, ev.missions.map(m => {
    const stars = missionStars(m.id); const lock = missionLock(m.id); const lv = missionLevel(m.id);
    const ens = []; const seen = new Set();
    for (const w of [...m.waves, ...(m.stormWaves || [])]) { for (const e of w.enemies) if (!seen.has(e.id)) { seen.add(e.id); ens.push([e.id, false]); } if (w.boss && !seen.has(w.boss.id)) { seen.add(w.boss.id); ens.push([w.boss.id, true]); } }
    const tokPrev = (12 + 4 * m.d + 18) * (stars ? 1 : 2);
    return h('div', { class: 'nle-card' + (stars ? ' done' : '') + (lock ? ' lock' : '') },
      h('div', { class: 'nle-row' }, h('span', { class: 'nle-num' }, `GÖREV ${m.idx + 1}`), h('span', { class: 'nle-sp' }), starsNode(h, stars)),
      h('h3', null, m.name),
      h('div', { class: 'nle-row', style: 'gap:4px' }, m.tags.map((t, i) => h('span', { class: 'nle-tag' + (i === 0 ? ' cl' : '') }, t))),
      h('div', { class: 'nle-desc' }, m.desc),
      h('div', { class: 'nle-ens' }, ens.slice(0, 8).map(([id, boss]) => h('div', { class: 'nle-en' + (boss || id.startsWith('b') ? ' boss' : ''), title: enemyName(id) || id, html: artHTML(safe(() => Por.enemyPortrait?.(id), '')) || '?' }))),
      h('div', { class: 'nle-dim' }, `Düşman Sv. ${lv} · Önerilen güç ${fmt(missionRecPower(m.id))} · ⚡${m.energy} · ${arenaLabel(m.arena)}`),
      m.requires?.cls ? h('div', { class: 'nle-dim' }, `${className(m.requires.cls)} kahramanların: ${ownedOfClass(m.requires.cls).length}`) : null,
      h('div', { class: 'nle-dim' }, `Ödül: ${stars ? '' : 'İlk zafer ×2 · '}~${tokPrev} jeton · En iyi: ${fmt(missionBest(m.id))} puan`),
      h('div', { class: 'nle-row' }, lock ? h('span', { class: 'nle-dim', style: 'color:#ffb3ba;flex:1' }, '🔒 ' + lock) : h('span', { class: 'nle-sp' }),
        h('button', { class: 'nle-btn' + (lock ? ' ghost' : ''), disabled: lock ? true : null, onclick: () => { sfx('ui_click'); playEventMission(m.id); } }, stars ? 'Tekrar ▶' : 'Savaş ▶')));
  }));
}

function renderShop(ev) {
  const { h } = Dom;
  const list = eventShop(ev.id);
  const card = (e) => {
    let art = '';
    if (e.kind === 'costume') art = safe(() => Por.portrait?.(e.heroId, e.costumeId), '');
    else if (e.kind === 'shards') art = safe(() => Por.portrait?.(e.heroId, 'base'), '');
    else if (e.item && P.ITEMS?.[e.item]) art = safe(() => Por.itemIcon?.(e.item), '');
    const can = e.left > 0 && tokens() >= e.price;
    return h('div', { class: 'nle-card' + (e.left <= 0 ? ' done' : '') },
      h('div', { class: 'nle-art', html: artHTML(art) || esc(e.icon || '🎁') }),
      h('div', { style: 'flex:1;min-width:0;display:flex;flex-direction:column;gap:4px' },
        h('b', { style: 'font-size:14px;line-height:1.15' }, e.name),
        h('span', { class: 'nle-dim', style: 'display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden' }, e.desc),
        h('div', { class: 'nle-row' },
          h('span', { class: 'nle-chip tk' }, `🪙 ${fmt(e.price)}`),
          h('span', { class: 'nle-dim' }, e.kind === 'costume' ? (e.owned ? 'Sahipsin' : 'Kalıcı') : `Kalan ${e.left}/${e.stock}`),
          h('span', { class: 'nle-sp' }),
          h('button', { class: 'nle-btn small' + (can ? ' gold' : ' ghost'), disabled: e.left <= 0 ? true : null, onclick: () => buyUI(e) }, e.left <= 0 ? (e.kind === 'costume' ? '✔' : 'Tükendi') : 'Al'))));
  };
  const sec = (title, kind) => { const items = list.filter(e => kind.includes(e.kind)); return items.length ? [h('div', { class: 'nle-sec' }, title), h('div', { class: 'nle-shop' }, items.map(card))] : []; };
  return h('div', null,
    h('div', { class: 'nle-dim' }, 'Etkinlik jetonlarını görevlerden, günlük bonustan ve sıralama ödüllerinden kazanırsın. Stoklar her hafta yenilenir; kostümler kalıcıdır.'),
    ...sec('Özel Etkinlik Kostümleri', ['costume']), ...sec('Öne Çıkan Kahraman Parçaları', ['shards']), ...sec('Eşyalar ve Biletler', ['item', 'crystals']));
}
async function buyUI(e) {
  if (e.left <= 0) return;
  if (tokens() < e.price) { sfx('ui_error'); toast(`Yetersiz etkinlik jetonu (${tokens()}/${e.price}).`, { type: 'err' }); return; }
  const ok = e.price >= 200 ? await (Shell.confirm?.(`${e.name} için ${e.price} etkinlik jetonu harcansın mı?`, { title: 'Satın Al', yes: 'Satın Al' }) ?? Promise.resolve(true)) : true;
  if (!ok) return;
  const r = buyEventItem(e.id);
  if (!r.ok) { sfx('ui_error'); toast(r.reason, { type: 'err' }); return; }
  sfx('ui_buy');
  if (e.kind === 'costume') toast(`${e.name} açıldı! Kahraman ekranından giyebilirsin.`, { type: 'gold', time: 3200 });
  else await Shell.rewardPopup?.(r.rewards, { title: 'Satın Alındı' });
  render();
}

function renderBoard() {
  const { h } = Dom;
  const rows = leaderboard();
  const me = rows.find(r => r.me);
  return h('div', { class: 'nle-lb' },
    h('div', { class: 'nle-dim', style: 'margin-bottom:6px' }, 'Puan = her görevin en iyi skorlarının toplamı (yıldız ve kalan can artırır). Rakip komutanların puanları hafta boyunca saat saat artar. Hafta bitince sıralamana göre ödül alırsın.'),
    ...rows.map(r => h('div', { class: 'nle-lr' + (r.me ? ' me' : '') + (r.rank <= 3 ? ' top' : '') }, h('span', { class: 'rk' }, r.rank <= 3 ? ['🥇', '🥈', '🥉'][r.rank - 1] : String(r.rank)),
      h('span', { class: 'nm' }, r.me ? `${r.name} (Sen)` : r.name), h('span', { class: 'sc' }, fmt(r.score)))),
    h('div', { class: 'nle-sec' }, 'Hafta Sonu Ödülleri'),
    ...RANK_REWARDS.map(t => h('div', { class: 'nle-lr' + (me && me.rank <= t.max && (t === RANK_REWARDS.find(x => me.rank <= x.max)) ? ' me' : '') }, h('span', { class: 'rk', style: 'width:auto;min-width:60px' }, t.name), h('span', { class: 'nm', style: 'font-weight:600' }, rewardText(t.rewards)))));
}

try { Shell.registerScreen?.('events', { title: 'Etkinlikler', bg: 'hidden', mount: mountEvents, unmount: unmountEvents }); }
catch (e) { console.warn('[events] registerScreen failed', e); }
