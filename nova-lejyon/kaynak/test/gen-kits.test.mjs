// Tests for src/gen/kits.js (owner: gen-kits). Run: node --test test/gen-kits.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../src/gen/kits.js';

const ELEMENTS_V2 = ['fire', 'ice', 'lightning', 'water', 'nature', 'void', 'light', 'shadow', 'cosmic', 'tech', 'sound', 'time',
  'crystal', 'physical', 'chaos', 'poison'];
const FXKEYS = ['lightning', 'fire', 'ice', 'energy', 'shadow', 'cosmic', 'nature', 'tech', 'water', 'sound', 'light', 'void', 'time',
  'crystal', 'rope', 'chaos', 'physical'];
const SFX = ['hit', 'hit_heavy', 'slash', 'punch', 'kick', 'shoot', 'laser', 'explosion', 'thunder', 'fire', 'ice', 'rope', 'energy', 'dash',
  'jump', 'land', 'whoosh', 'heal', 'shield', 'charge', 'ult', 'roar', 'magic', 'void', 'water', 'sonic', 'crystal', 'metal'];

test('suffix harmony: genitive / accusative / dative / locative / ablative on many words', () => {
  const cases = [
    // word, in, i, e, de, den
    ['ateş', 'ateşin', 'ateşi', 'ateşe', 'ateşte', 'ateşten'],
    ['buz', 'buzun', 'buzu', 'buza', 'buzda', 'buzdan'],
    ['göz', 'gözün', 'gözü', 'göze', 'gözde', 'gözden'],
    ['zaman', 'zamanın', 'zamanı', 'zamana', 'zamanda', 'zamandan'],
    ['gölge', 'gölgenin', 'gölgeyi', 'gölgeye', 'gölgede', 'gölgeden'],
    ['doğa', 'doğanın', 'doğayı', 'doğaya', 'doğada', 'doğadan'],
    ['ruh', 'ruhun', 'ruhu', 'ruha', 'ruhta', 'ruhtan'],
    ['köprü', 'köprünün', 'köprüyü', 'köprüye', 'köprüde', 'köprüden'],
    ['kale', 'kalenin', 'kaleyi', 'kaleye', 'kalede', 'kaleden'],
    ['yıldız', 'yıldızın', 'yıldızı', 'yıldıza', 'yıldızda', 'yıldızdan'],
    ['kaos', 'kaosun', 'kaosu', 'kaosa', 'kaosta', 'kaostan'],
    ['ses', 'sesin', 'sesi', 'sese', 'seste', 'sesten'],
    ['şimşek', 'şimşeğin', 'şimşeği', 'şimşeğe', 'şimşekte', 'şimşekten'],
    ['boşluk', 'boşluğun', 'boşluğu', 'boşluğa', 'boşlukta', 'boşluktan'],
    ['ışık', 'ışığın', 'ışığı', 'ışığa', 'ışıkta', 'ışıktan'],
    ['kitap', 'kitabın', 'kitabı', 'kitaba', 'kitapta', 'kitaptan'],
    ['ağaç', 'ağacın', 'ağacı', 'ağaca', 'ağaçta', 'ağaçtan'],
    ['güç', 'gücün', 'gücü', 'güce', 'güçte', 'güçten'],
    ['renk', 'rengin', 'rengi', 'renge', 'renkte', 'renkten'],
    ['gök', 'göğün', 'göğü', 'göğe', 'gökte', 'gökten'],
    ['ok', 'okun', 'oku', 'oka', 'okta', 'oktan'],
    ['top', 'topun', 'topu', 'topa', 'topta', 'toptan'],
    ['kanat', 'kanadın', 'kanadı', 'kanada', 'kanatta', 'kanattan'],
    ['hayat', 'hayatın', 'hayatı', 'hayata', 'hayatta', 'hayattan'],
    ['robot', 'robotun', 'robotu', 'robota', 'robotta', 'robottan'],
    ['kristal', 'kristalin', 'kristali', 'kristale', 'kristalde', 'kristalden'],
    ['saat', 'saatin', 'saati', 'saate', 'saatte', 'saatten'],
    ['zehir', 'zehrin', 'zehri', 'zehre', 'zehirde', 'zehirden'],
    ['şehir', 'şehrin', 'şehri', 'şehre', 'şehirde', 'şehirden'],
    ['burun', 'burnun', 'burnu', 'burna', 'burunda', 'burundan'],
    ['hak', 'hakkın', 'hakkı', 'hakka', 'hakta', 'haktan'],
    ['su', 'suyun', 'suyu', 'suya', 'suda', 'sudan'],
    ['Işık', 'Işığın', 'Işığı', 'Işığa', 'Işıkta', 'Işıktan'],
    ['Kozmos', 'Kozmosun', 'Kozmosu', 'Kozmosa', 'Kozmosta', 'Kozmostan'],
    ['teknoloji', 'teknolojinin', 'teknolojiyi', 'teknolojiye', 'teknolojide', 'teknolojiden'],
    ['BOŞLUK', 'BOŞLUĞUN', 'BOŞLUĞU', 'BOŞLUĞA', 'BOŞLUKTA', 'BOŞLUKTAN'],
  ];
  for (const [w, gen, acc, dat, loc, abl] of cases) {
    assert.equal(K.ekle(w, 'in'), gen, `${w} +in`);
    assert.equal(K.ekle(w, 'i'), acc, `${w} +i`);
    assert.equal(K.ekle(w, 'e'), dat, `${w} +e`);
    assert.equal(K.ekle(w, 'de'), loc, `${w} +de`);
    assert.equal(K.ekle(w, 'den'), abl, `${w} +den`);
  }
});

test('suffix harmony: le / li / siz / ler / lik / ci / si / dir', () => {
  const cases = [
    ['ateş', 'ateşle', 'ateşli', 'ateşsiz', 'ateşler', 'ateşlik', 'ateşçi', 'ateşi', 'ateştir'],
    ['buz', 'buzla', 'buzlu', 'buzsuz', 'buzlar', 'buzluk', 'buzcu', 'buzu', 'buzdur'],
    ['gölge', 'gölgeyle', 'gölgeli', 'gölgesiz', 'gölgeler', 'gölgelik', 'gölgeci', 'gölgesi', 'gölgedir'],
    ['doğa', 'doğayla', 'doğalı', 'doğasız', 'doğalar', 'doğalık', 'doğacı', 'doğası', 'doğadır'],
    ['güç', 'güçle', 'güçlü', 'güçsüz', 'güçler', 'güçlük', 'güççü', 'gücü', 'güçtür'],
    ['ordu', 'orduyla', 'ordulu', 'ordusuz', 'ordular', 'orduluk', 'orducu', 'ordusu', 'ordudur'],
    ['göz', 'gözle', 'gözlü', 'gözsüz', 'gözler', 'gözlük', 'gözcü', 'gözü', 'gözdür'],
    ['su', 'suyla', 'sulu', 'susuz', 'sular', 'suluk', 'sucu', 'suyu', 'sudur'],
  ];
  for (const [w, le, li, siz, ler, lik, ci, si, dir] of cases) {
    assert.equal(K.ekle(w, 'le'), le, `${w} +le`);
    assert.equal(K.ekle(w, 'li'), li, `${w} +li`);
    assert.equal(K.ekle(w, 'siz'), siz, `${w} +siz`);
    assert.equal(K.ekle(w, 'ler'), ler, `${w} +ler`);
    assert.equal(K.ekle(w, 'lik'), lik, `${w} +lik`);
    assert.equal(K.ekle(w, 'ci'), ci, `${w} +ci`);
    assert.equal(K.ekle(w, 'si'), si, `${w} +si`);
    assert.equal(K.ekle(w, 'dir'), dir, `${w} +dir`);
  }
});

test('suffix: spelled aliases map to the same suffix', () => {
  assert.equal(K.ekle('zaman', 'ın'), 'zamanın');
  assert.equal(K.ekle('zaman', 'nin'), 'zamanın');
  assert.equal(K.ekle('zaman', 'da'), 'zamanda');
  assert.equal(K.ekle('ateş', 'ta'), 'ateşte');
  assert.equal(K.ekle('ateş', 'yla'), 'ateşle');
  assert.equal(K.ekle('ateş', 'a'), 'ateşe');
  assert.equal(K.ekle('ateş', 'xyz'), 'ateşxyz'); // unknown suffix appended raw
});

test('suffix: proper names, numbers, percents and acronyms take an apostrophe', () => {
  assert.equal(K.ekle('Volkar', 'in', { proper: true }), "Volkar'ın");
  assert.equal(K.ekle('Volkar', 'e', { proper: true }), "Volkar'a");
  assert.equal(K.ekle('Burak', 'i', { proper: true }), "Burak'ı"); // no softening on names
  assert.equal(K.ekle('Selin', 'den', { proper: true }), "Selin'den");
  assert.equal(K.ekle('Aysu', 'in', { proper: true }), "Aysu'nun");
  assert.equal(K.ekle('Titan-X', 'in', { proper: true }), "Titan-X'in");
  assert.equal(K.ekle('Mehmet Ali', 'e', { proper: true }), "Mehmet Ali'ye");
  assert.equal(K.ekle('TNT', 'in'), "TNT'nin");
  assert.equal(K.ekle('3', 'e'), "3'e");
  assert.equal(K.ekle('3', 'i'), "3'ü");
  assert.equal(K.ekle('6', 'de'), "6'da");
  assert.equal(K.ekle('5', 'de'), "5'te");
  assert.equal(K.ekle('%80', 'e'), "%80'e");
  assert.equal(K.ekle('%25', 'si'), "%25'i");
  assert.equal(K.ekle('%20', 'si'), "%20'si");
  assert.equal(K.ekle('%40', 'den'), "%40'tan");
  assert.equal(K.ekle('%100', 'e'), "%100'e");
  assert.equal(K.ekle('1000', 'de'), "1000'de");
  assert.equal(K.ekle('2,5', 'e'), "2,5'e");
  assert.equal(K.ekle('%30', 'i'), "%30'u");
  assert.equal(K.ekle('%90', 'in'), "%90'ın");
});

test('suffix: possessive compounds get the pronominal n', () => {
  assert.equal(K.ekle('Fırtına Kalesi', 'e'), 'Fırtına Kalesine');
  assert.equal(K.ekle('Fırtına Kalesi', 'de'), 'Fırtına Kalesinde');
  assert.equal(K.ekle('Fırtına Kalesi', 'in'), 'Fırtına Kalesinin');
  assert.equal(K.ekle('Fırtına Kalesi', 'si'), 'Fırtına Kalesi');
  assert.equal(K.ekle('Uyanış Akademisi', 'de', { proper: true }), "Uyanış Akademisi'nde");
  assert.equal(K.ekle('Gök Kalkanı', 'e', { proper: true, compound: true }), "Gök Kalkanı'na");
  assert.equal(K.ekle('Kara Su', 'e'), 'Kara Suya');
});

test('harmony helper and number words', () => {
  assert.deepEqual(K.harmony('ateş'), { back: false, round: false, lastVowel: 'e', endsVowel: false, hard: true });
  assert.equal(K.harmony('kristal').back, false);
  assert.equal(K.harmony('ordu').round, true);
  assert.equal(K.numberWord('%80'), 'seksen');
  assert.equal(K.numberWord('2,5'), 'beş');
  assert.equal(K.numberWord('1000'), 'bin');
  assert.equal(K.numberWord('300'), 'yüz');
  assert.equal(K.trLower('IŞIK İZİ'), 'ışık izi');
  assert.equal(K.trUpper('ışık izi'), 'IŞIK İZİ');
  assert.equal(K.fmtNum(2.5), '2,5');
  assert.equal(K.fmtNum(3), '3');
  assert.equal(K.pct(0.8), '%80');
});

test('ELEMENT_INFO covers all 16 v2 elements with valid FxKey / SfxName / color', () => {
  assert.deepEqual(Object.keys(K.ELEMENT_INFO).sort(), ELEMENTS_V2.slice().sort());
  const names = new Set();
  for (const id of ELEMENTS_V2) {
    const e = K.ELEMENT_INFO[id];
    assert.ok(e.name && e.adj && e.hasar, id);
    assert.ok(FXKEYS.includes(e.fx), `${id} fx ${e.fx}`);
    assert.ok(SFX.includes(e.sfx), `${id} sfx ${e.sfx}`);
    assert.match(e.color, /^#[0-9a-f]{6}$/i);
    assert.equal(K.elementColor(id), e.color);
    assert.ok(K.STATUS_NAMES[e.status], `${id} status ${e.status}`);
    names.add(e.name);
  }
  assert.equal(names.size, 16);
  assert.equal(K.elementColor('nope'), '#9ca3af');
  assert.equal(K.elementColor('#123456'), '#123456');
});

test('mulberry32 / shuffleSeeded / pickWeighted / uniquePicker are deterministic and correct', () => {
  const a = K.mulberry32(7), b = K.mulberry32(7);
  for (let i = 0; i < 20; i++) assert.equal(a(), b());
  const arr = Array.from({ length: 30 }, (_, i) => i);
  const s1 = K.shuffleSeeded(arr, K.mulberry32(5)), s2 = K.shuffleSeeded(K.mulberry32(5), arr);
  assert.deepEqual(s1, s2);
  assert.deepEqual(s1.slice().sort((x, y) => x - y), arr);
  assert.notDeepEqual(s1, arr);
  assert.deepEqual(arr, Array.from({ length: 30 }, (_, i) => i)); // input untouched
  // weighted: map form, object form, pair form
  const r = K.mulberry32(11); const cnt = { a: 0, b: 0, c: 0 };
  for (let i = 0; i < 6000; i++) cnt[K.pickWeighted(r, { a: 1, b: 2, c: 0 })]++;
  assert.equal(cnt.c, 0);
  assert.ok(cnt.b > cnt.a * 1.6 && cnt.b < cnt.a * 2.5, JSON.stringify(cnt));
  const o = K.pickWeighted(r, [{ id: 'x', w: 0 }, { id: 'y', w: 5 }]);
  assert.equal(o.id, 'y');
  assert.equal(K.pickWeighted(r, [['p', 0], ['q', 1]]), 'q');
  assert.ok(['m', 'n'].includes(K.pickWeighted(r, ['m', 'n'])));
  assert.ok(['m', 'n'].includes(K.pickWeighted(r, { m: 0, n: 0 }))); // zero total → uniform
  // unique picker: no repeats inside a cycle
  const up = K.uniquePicker(K.mulberry32(3), ['a', 'b', 'c', 'd', 'e']);
  const first = new Set(); for (let i = 0; i < 5; i++) first.add(up.next());
  assert.equal(first.size, 5);
  assert.ok(up.next()); assert.equal(up.cycle, 2);
  assert.equal(new Set(K.uniquePicker(K.mulberry32(4), [1, 2, 3, 4, 5, 6]).take(6)).size, 6);
  const even = K.uniquePicker(K.mulberry32(4), [1, 2, 3, 4, 5, 6]);
  assert.equal(even.next((x) => x % 2 === 0) % 2, 0);
});

const CHAIN = { id: 'kz_test_chain', names: ['{element} Zinciri', '{elementAdj} Sıçrayış', 'Zincirleme {element}'],
  desc: '{jumps} kez zincirlenen {element}, her sıçramada {decay} hasar.', type: 'chain', cd: [6, 9], power: [2.5, 3.5], anim: 'cast',
  fx: '{element}', sfx: '{element}', color: '{element}', params: { jumps: [3, 5], range: [5, 7], decay: [0.7, 0.85] } };
const ZONE = { id: 'kz_test_zone', names: ['{element} Halkası', '{element:in} Nefesi', '{elementAdj} Çember'], desc: 'Etrafına {element} dalgası yayar.',
  type: 'zone', cd: [7, 10], power: [2, 3], anim: 'slam', fx: '{element}', params: { radius: [3.5, 5], duration: [3, 5], ticks: [6, 10], slow: [0.5, 0.7] } };
const SUMMON = { id: 'kz_test_summon', names: ['Muhafız Çağrısı', 'Sürü'], desc: '{hero:in} çağrısına uyan yardımcılar gelir.', type: 'summon',
  cd: [12, 14], power: [1, 2], anim: 'summon', fx: '{element}', params: { count: [1, 3], duration: [8, 12], unit: { hp: [0.3, 0.4], atk: [0.2, 0.3], kind: ['wolf', 'drone'] } } };
const ULT = { id: 'kz_test_ult', names: ['{element} Kıyameti', '{elementAdj} Kıyamet', 'Son {element}'],
  desc: 'Gökten {count} {element} meteoru indirir; {radius} m alanı yerle bir eder.', type: 'rain', cd: [22, 26], power: [7, 9], anim: 'roar',
  fx: '{element}', params: { radius: [6, 8], count: [10, 16], duration: [2, 3] } };

test('rollSkill: params stay inside template ranges, counts are integers, fields are v1 schema', () => {
  const rng = K.mulberry32(99);
  for (let i = 0; i < 400; i++) {
    const el = ELEMENTS_V2[i % 16];
    const c = K.rollSkill(CHAIN, rng, { element: el, heroName: 'Volkar' });
    assert.ok(Number.isInteger(c.params.jumps) && c.params.jumps >= 3 && c.params.jumps <= 5, 'jumps');
    assert.ok(c.params.range >= 5 && c.params.range <= 7, 'range');
    assert.ok(c.params.decay >= 0.7 && c.params.decay <= 0.85, 'decay');
    assert.ok(c.cd >= 6 && c.cd <= 9 && (c.cd * 2) % 1 === 0, 'cd');
    assert.ok(c.power >= 2.5 && c.power <= 3.5, 'power');
    assert.equal(c.element, el);
    assert.equal(c.fx, K.ELEMENT_INFO[el].fx);
    assert.equal(c.color, K.ELEMENT_INFO[el].color);
    assert.equal(c.sfx, K.ELEMENT_INFO[el].sfx);
    assert.equal(c.type, 'chain');
    assert.equal(c.id, 'kz_test_chain');
    assert.equal(c.tpl, 'kz_test_chain');
    assert.ok(c.status && K.STATUS_NAMES[c.status.id] && c.status.chance > 0 && c.status.chance < 1);
    assert.ok(!/[{}]/.test(c.name + c.desc), c.name + ' ' + c.desc);
    // desc states the rolled numbers
    assert.ok(c.desc.includes(`${c.params.jumps} kez`), c.desc);
    assert.ok(c.desc.includes(K.pct(c.params.decay)), c.desc);
    const s = K.rollSkill(SUMMON, rng, { element: el, heroName: 'Volkar' });
    assert.ok(Number.isInteger(s.params.count) && s.params.count >= 1 && s.params.count <= 3);
    assert.ok(['wolf', 'drone'].includes(s.params.unit.kind));
    assert.ok(s.params.unit.hp >= 0.3 && s.params.unit.hp <= 0.4);
    assert.equal(s.status, undefined, 'utility skills carry no status');
    assert.ok(s.desc.startsWith("Volkar'ın çağrısına"), s.desc);
    assert.match(s.desc, /\d/);
  }
});

test('rollSkill: descriptions read naturally and always contain real numbers', () => {
  const z = K.rollSkill(ZONE, K.mulberry32(5), { element: 'water' });
  assert.ok(/^Etrafına su dalgası yayar\. /.test(z.desc), z.desc); // element lower-case mid-sentence
  assert.ok(z.desc.includes(`${K.fmtNum(z.params.radius)} m alan`), z.desc);
  assert.ok(z.desc.includes(K.pct(1 - z.params.slow) + ' yavaşlatır'), z.desc);
  assert.ok(z.desc.includes(K.pct(z.power) + ' su hasarı'), z.desc);
  assert.ok(z.detail.length > 10 && /\d/.test(z.detail));
  const names = new Set();
  for (let i = 0; i < 60; i++) names.add(K.rollSkill(ZONE, K.mulberry32(i), { element: 'void' }).name);
  assert.ok(names.has('Boşluk Halkası') && names.has('Boşluğun Nefesi') && names.has('Yutucu Çember'), [...names].join(','));
  const u = K.rollSkill(ULT, K.mulberry32(8), { element: 'cosmic', ult: true });
  assert.equal(u.ult, true);
  assert.ok(u.desc.startsWith('ULTİ: Gökten ' + u.params.count + ' kozmos meteoru'), u.desc);
  assert.ok(u.cd >= 22 && u.cd <= 26);
  assert.ok(u.status.chance >= 0.6, 'ult status chance is higher');
  // a template with no number placeholders still gets numbers
  const bare = K.rollSkill({ id: 'x_bare', names: ['Kalkan'], desc: 'Kendini korur', type: 'shield', params: { amount: [0.2, 0.3], duration: [5, 7] } }, K.mulberry32(1), { element: 'light' });
  assert.match(bare.desc, /^Kendini korur\. Kendine \d+(,\d)? sn boyunca maksimum canının %\d+'(i|ı|u|ü|si|sı|su|sü) kadar kalkan verir\.$/, bare.desc);
  // every v2 SkillType has a numeric detail sentence
  const TYPES = ['dash', 'leap', 'aoe', 'cone', 'projectile', 'beam', 'storm', 'pull', 'vortex', 'zone', 'summon', 'buff', 'heal', 'shield',
    'teleport', 'timestop', 'transform', 'barrage', 'chain', 'ricochet', 'clone', 'blink_strike', 'wall', 'mine', 'rain', 'orbit',
    'charge_shot', 'air_launch', 'ground_spike', 'mark', 'drain', 'taunt', 'reflect', 'revive', 'whirl', 'shockwave', 'portal',
    'time_rewind', 'fly_dive', 'beam_sweep'];
  for (const type of TYPES) {
    const sk = K.rollSkill({ id: 't_' + type, names: ['Deneme'], desc: '', type, params: {} }, K.mulberry32(2), { element: 'fire' });
    assert.match(sk.desc, /\d/, type + ': ' + sk.desc);
    assert.ok(!/undefined|NaN|\{|\}/.test(sk.desc), type + ': ' + sk.desc);
  }
});

test('rollSkill: element resolution (template element, {hero}, literal fx)', () => {
  const r = K.mulberry32(1);
  assert.equal(K.rollSkill({ ...CHAIN, element: 'ice' }, r, { element: 'fire' }).element, 'ice');
  assert.equal(K.rollSkill({ ...CHAIN, element: '{hero}' }, r, { element: 'tech' }).element, 'tech');
  const lit = K.rollSkill({ ...ZONE, fx: 'lightning', color: '#123456', sfx: 'thunder' }, r, { element: 'fire' });
  assert.equal(lit.element, 'lightning'); assert.equal(lit.color, '#123456'); assert.equal(lit.sfx, 'thunder');
  const st = K.rollSkill({ ...CHAIN, status: { id: 'stun', chance: [0.5, 0.5], time: 1.2 } }, r, { element: 'fire' });
  assert.deepEqual(st.status, { id: 'stun', chance: 0.5, time: 1.2 });
  assert.equal(K.rollSkill({ ...CHAIN, status: null }, r, { element: 'fire' }).status, undefined);
  assert.equal(K.rollSkill(CHAIN, r, { element: 'bogus' }).element, 'physical');
});

test('rollSkill / rollHit are deterministic for the same seed', () => {
  const run = (seed) => {
    const r = K.mulberry32(seed);
    return [K.rollSkill(CHAIN, r, { element: 'fire', heroName: 'Arda' }), K.rollSkill(ULT, r, { element: 'ice', ult: true }),
      K.rollHit({ dmg: [0.8, 1.2], range: [2, 2.6], arc: [80, 100], anim: 'slash', fx: '{element}', knock: [1, 2] }, r, 'void')];
  };
  assert.deepEqual(run(1234), run(1234));
  assert.notDeepEqual(run(1234), run(4321));
});

test('rollHit / rollCombo: ranges, element fx/colour, last hit strongest', () => {
  const r = K.mulberry32(77);
  for (let i = 0; i < 200; i++) {
    const h = K.rollHit({ dmg: [0.8, 1.0], range: 10, arc: [15, 25], anim: 'shoot', proj: { speed: [22, 26], size: 0.2, color: '{element}', kind: ['bolt', 'orb'] }, fx: '{element}', sfx: 'laser' }, r, 'void');
    assert.ok(h.dmg >= 0.8 && h.dmg <= 1.0);
    assert.ok(Number.isInteger(h.arc) && h.arc >= 15 && h.arc <= 25);
    assert.ok(h.proj.speed >= 22 && h.proj.speed <= 26);
    assert.ok(['bolt', 'orb'].includes(h.proj.kind));
    assert.equal(h.proj.color, K.ELEMENT_INFO.void.color);
    assert.equal(h.fx, 'void');
    assert.equal(h.sfx, 'laser');
  }
  const d = K.rollHit({}, r, 'fire');
  assert.equal(d.dmg, 1); assert.equal(d.fx, 'fire'); assert.equal(d.anim, 'punch');
  const combo = K.rollCombo([{ dmg: [1, 1.4] }, { dmg: [1, 1.4] }, { dmg: [0.9, 1] }], K.mulberry32(2), 'ice');
  assert.equal(combo.length, 3);
  assert.ok(combo[2].dmg > Math.max(combo[0].dmg, combo[1].dmg));
});

test('signature format and round-trip', () => {
  const r = K.mulberry32(3);
  const skills = [K.rollSkill(CHAIN, r, { element: 'fire' }), K.rollSkill(ZONE, r, { element: 'fire' }), 'kz_other'];
  const ult = K.rollSkill(ULT, r, { element: 'fire', ult: true });
  const sig = K.signature({ combo: 4, skills, ult, trait: 'infaz', anim: 'swords', element: 'fire' });
  assert.equal(sig, '4|kz_test_chain,kz_test_zone,kz_other|kz_test_ult|infaz|swords|fire');
  assert.match(sig, /^\d+\|[^|]+,[^|]+,[^|]+\|[^|]+\|[^|]+\|[^|]+\|[^|]+$/);
  assert.deepEqual(K.parseSignature(sig), { combo: 4, skills: ['kz_test_chain', 'kz_test_zone', 'kz_other'], ult: 'kz_test_ult', trait: 'infaz', anim: 'swords', element: 'fire' });
  assert.notEqual(sig, K.signature({ combo: 4, skills, ult, trait: 'infaz', anim: 'swords', element: 'ice' }));
});

test('composeBio / composeLine fill names with correct suffixes', () => {
  const bio = K.composeBio('{name}, {epithet} olarak bilinir. {element:in} gücünü {name:den} başka kimse taşıyamaz. {faction:e} katıldı.',
    { name: 'Arda Kıran', epithet: 'Kızıl Fırtına', element: 'fire', faction: 'Gök Kalkanı' });
  assert.equal(bio, "Arda Kıran, Kızıl Fırtına olarak bilinir. Ateşin gücünü Arda Kıran'dan başka kimse taşıyamaz. Gök Kalkanı'na katıldı.");
  assert.equal(K.composeLine(['{name:in} sırası!', 'Hazırım.'], { name: 'Aysu' }, K.mulberry32(1)).length > 0, true);
  assert.equal(K.composeLine('{name:in} sırası!', { name: 'Aysu' }), "Aysu'nun sırası!");
  assert.equal(K.composeLine('{bilinmeyen} Geliyorum!', {}), 'Geliyorum!');
});

test('kitScore: positive, rises with stats and skills, v1 heroes sane', async () => {
  const base = { base: { hp: 1200, atk: 120, def: 60, crit: 10, spd: 6 }, basic: { combo: [{ dmg: 1 }, { dmg: 1.1 }, { dmg: 1.6 }] },
    skills: [{ type: 'aoe', power: 3, cd: 8 }, { type: 'dash', power: 2.5, cd: 7 }, { type: 'heal', power: 1, cd: 12, params: { amount: 0.2, team: true } },
      { type: 'storm', power: 8, cd: 24, ult: true }] };
  const s0 = K.kitScore(base);
  assert.ok(s0 > 0 && Number.isInteger(s0));
  assert.ok(K.kitScore({ ...base, base: { ...base.base, atk: 180 } }) > s0);
  assert.ok(K.kitScore({ ...base, base: { ...base.base, hp: 1800 } }) > s0);
  assert.ok(K.kitScore({ ...base, skills: base.skills.map((s) => ({ ...s, power: s.power * 1.5 })) }) > s0);
  assert.ok(K.kitScore({}) > 0);
  const bd = K.kitBreakdown(base);
  assert.ok(bd.offense > 0 && bd.durability > 0 && bd.total === s0);
  const { HEROES: A } = await import('../src/data/heroes_a.js');
  for (const h of A) { const s = K.kitScore(h); assert.ok(s > 50 && s < 1000, h.id + ' ' + s); }
});

test('performance: 8000 rolled skills well under budget', () => {
  const r = K.mulberry32(9);
  const t = performance.now();
  for (let i = 0; i < 8000; i++) K.rollSkill(i % 2 ? CHAIN : ZONE, r, { element: ELEMENTS_V2[i % 16], heroName: 'Kahraman' });
  const ms = performance.now() - t;
  assert.ok(ms < 400, ms + ' ms');
});
