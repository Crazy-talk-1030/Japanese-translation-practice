import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const Logic = require('../logic.js');

test('normalizeRomaji trims, lowercases, removes spaces/hyphens', () => {
  assert.equal(Logic.normalizeRomaji('  O Ha-Yo  '), 'ohayo');
  assert.equal(Logic.normalizeRomaji('Ta Be Ru'), 'taberu');
});

test('isRomajiMatch accepts common equivalents and n/nn', () => {
  assert.equal(Logic.isRomajiMatch('Si', 'shi'), true);
  assert.equal(Logic.isRomajiMatch('tsu', 'tu'), true);
  assert.equal(Logic.isRomajiMatch('chi', 'ti'), true);
  assert.equal(Logic.isRomajiMatch('ZI', 'ji'), true);
  assert.equal(Logic.isRomajiMatch('fu', 'hu'), true);
  assert.equal(Logic.isRomajiMatch('sha', 'sya'), true);
  assert.equal(Logic.isRomajiMatch('cya', 'cha'), true);
  assert.equal(Logic.isRomajiMatch('ju', 'jyu'), true);
  // ん: konnichiwa (nn) should accept n variant
  assert.equal(Logic.isRomajiMatch('konnichiwa', 'konnichiwa'), true);
  assert.equal(Logic.isRomajiMatch('konichiwa', 'konnichiwa'), true);
  // long vowel common forms
  assert.equal(Logic.isRomajiMatch('gakkou', 'gakkou'), true);
  assert.equal(Logic.isRomajiMatch('gakko', 'gakkou'), true);
  assert.equal(Logic.isRomajiMatch('ohayo', 'ohayou'), true);
  assert.equal(Logic.isRomajiMatch('ko-hi-', 'koohii'), true);
});

test('isRomajiMatch rejects wrong answer and empty', () => {
  assert.equal(Logic.isRomajiMatch('tabero', 'taberu'), false);
  assert.equal(Logic.isRomajiMatch('', 'taberu'), false);
  assert.equal(Logic.isRomajiMatch('   ', 'taberu'), false);
});

test('evaluateAnswer enforces consecutive-wrong reveal rule', () => {
  const w = { jp: '食べる', kana: 'たべる', romaji: 'taberu', cn: '吃' };
  const r1 = Logic.evaluateAnswer('tabero', w, 0);
  assert.deepEqual([r1.status, r1.consecutiveWrong, r1.showAnswer], ['wrong', 1, false]);
  const r2 = Logic.evaluateAnswer('tabero', w, 1);
  assert.deepEqual([r2.status, r2.consecutiveWrong, r2.showAnswer], ['wrong', 2, true]);
  assert.equal(r2.correctAnswer, 'taberu');
  const r3 = Logic.evaluateAnswer('taberu', w, 2);
  assert.deepEqual([r3.status, r3.consecutiveWrong, r3.showAnswer], ['correct', 0, false]);
  assert.equal(Logic.evaluateAnswer('   ', w, 0).status, 'empty');
});

test('mergeWrongBooks merges by jp+kana and accumulates count', () => {
  const existing = [{ key: '食べる__たべる', jp: '食べる', kana: 'たべる', romaji: 'taberu', cn: '吃', wrongCount: 1, lastWrongInput: 'tabero', lastWrongAt: '2026-12-05T00:00:00.000Z' }];
  const incoming = [{ key: '食べる__たべる', jp: '食べる', kana: 'たべる', romaji: 'taberu', cn: '吃', wrongCount: 2, lastWrongInput: 'taberu?', lastWrongAt: '2026-12-05T01:00:00.000Z' }];
  const out = Logic.mergeWrongBooks(existing, incoming);
  assert.equal(out.merged.length, 1);
  assert.equal(out.merged[0].wrongCount, 3);
  assert.equal(out.merged[0].lastWrongInput, 'taberu?');
  assert.equal(out.updated, 1);
});

test('upsertWrongBook adds and updates record', () => {
  const word = { jp: '水', kana: 'みず', romaji: 'mizu', cn: '水' };
  const book1 = Logic.upsertWrongBook([], word, 'miso', '2026-12-05T00:00:00.000Z');
  assert.equal(book1.length, 1);
  assert.equal(book1[0].wrongCount, 1);
  const book2 = Logic.upsertWrongBook(book1, word, 'mezu', '2026-12-05T01:00:00.000Z');
  assert.equal(book2.length, 1);
  assert.equal(book2[0].wrongCount, 2);
  assert.equal(book2[0].lastWrongInput, 'mezu');
});

test('parseWordImport validates required fields', () => {
  const bad1 = Logic.parseWordImport('{"jp":"a"}');
  assert.equal(bad1.ok, false);
  const bad2 = Logic.parseWordImport('[{"jp":"食べる","kana":"たべる","romaji":"","cn":"吃"}]');
  assert.equal(bad2.ok, false);
  const ok = Logic.parseWordImport('[{"jp":"食べる","kana":"たべる","romaji":"taberu","cn":"吃"}]');
  assert.equal(ok.ok, true);
  assert.equal(ok.words[0].romaji, 'taberu');
});

test('mergeWordLists supports replace and add with dedupe', () => {
  const base = [{ jp: '食べる', kana: 'たべる', romaji: 'taberu', cn: '吃' }];
  const incoming = [
    { jp: '食べる', kana: 'たべる', romaji: 'taberu', cn: '吃' },
    { jp: '水', kana: 'みず', romaji: 'mizu', cn: '水' }
  ];
  const added = Logic.mergeWordLists(base, incoming, 'add');
  assert.equal(added.words.length, 2);
  assert.equal(added.skipped, 1);
  assert.equal(added.added, 1);
  const replaced = Logic.mergeWordLists(base, incoming, 'replace');
  assert.equal(replaced.words.length, 2);
});
