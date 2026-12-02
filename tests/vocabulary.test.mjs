import test from 'node:test'
import assert from 'node:assert/strict'
import {
  createWord, dueWords, reviewWord, validateVocabularyItems, REVIEW_INTERVALS,
} from '../src/lib/vocabulary.ts'

test('new words are trimmed and scheduled tomorrow across month/year boundaries', () => {
  const word = createWord({ word: '  habitat ', meaning: ' 栖息地 ', source: '剑18 T1' }, '2026-12-31')
  assert.equal(word.word, 'habitat')
  assert.equal(word.meaning, '栖息地')
  assert.equal(word.dueDate, '2027-01-01')
  assert.equal(word.stage, 0)
  assert.equal(word.reviewCount, 0)
  assert.equal(word.example, '')
  assert.equal(createWord({ word: 'x', meaning: '甲' }, '2028-02-28').dueDate, '2028-02-29')
})

test('known reviews advance using the actual review day, then repeat every 30 days', () => {
  assert.deepEqual(REVIEW_INTERVALS, [1, 3, 7, 14, 30])
  const original = createWord({ word: 'habitat', meaning: '栖息地' }, '2026-11-01')
  let word = reviewWord(original, 'known', '2026-11-10')
  assert.equal(word.stage, 1)
  assert.equal(word.dueDate, '2026-11-13')
  word = reviewWord(word, 'known', '2026-11-13')
  assert.equal(word.dueDate, '2026-11-20')
  word = reviewWord(word, 'known', '2026-11-20')
  assert.equal(word.dueDate, '2026-12-04')
  word = reviewWord(word, 'known', '2026-12-04')
  assert.equal(word.dueDate, '2027-01-03')
  word = reviewWord(word, 'known', '2027-01-03')
  assert.equal(word.dueDate, '2027-02-02')
  assert.equal(word.stage, 4)
  assert.equal(word.reviewCount, 5)
  assert.equal(original.reviewCount, 0, 'review leaves the previous value unchanged')
})

test('again resets the interval without erasing review count', () => {
  const original = { ...createWord({ word: 'retain', meaning: '记住' }, '2026-11-01'), stage: 4, reviewCount: 7 }
  const word = reviewWord(original, 'again', '2026-11-30')
  assert.equal(word.stage, 0)
  assert.equal(word.dueDate, '2026-12-01')
  assert.equal(word.reviewCount, 8)
})

test('dueWords includes overdue words but excludes future words and does not mutate input', () => {
  const late = createWord({ word: 'late', meaning: '迟' }, '2026-11-01')
  const today = createWord({ word: 'today', meaning: '今天' }, '2026-11-03')
  const future = createWord({ word: 'future', meaning: '未来' }, '2026-11-04')
  const words = [future, today, late]
  assert.deepEqual(dueWords(words, '2026-11-04').map(word => word.word), ['late', 'today'])
  assert.equal(words[0], future)
  assert.equal(late.reviewCount, 0)
})

test('invalid dates and impossible review chronology are rejected', () => {
  for (const date of ['2026-02-29', '2026-02-30', '2026-13-01', '2026-1-01', 'yesterday']) {
    assert.throws(() => createWord({ word: 'x', meaning: '甲' }, date), TypeError)
  }
  const word = createWord({ word: 'x', meaning: '甲' }, '2026-11-04')
  assert.throws(() => reviewWord(word, 'known', '2026-11-03'), RangeError)
  assert.throws(() => reviewWord(word, 'wrong', '2026-11-04'), TypeError)
  assert.throws(() => dueWords([word], '2026-02-30'), TypeError)
})

test('backup validation rejects malformed records and duplicate IDs', () => {
  const word = createWord({ word: 'habitat', meaning: '栖息地' }, '2026-11-01')
  assert.equal(validateVocabularyItems([]), true)
  assert.equal(validateVocabularyItems(JSON.parse(JSON.stringify([word]))), true)
  for (const invalid of [
    null, {}, [null], [{ ...word, word: '' }], [{ ...word, word: 'x'.repeat(101) }],
    [{ ...word, example: false }], [{ ...word, stage: 5 }], [{ ...word, stage: 0.5 }],
    [{ ...word, reviewCount: -1 }], [{ ...word, reviewCount: 1.5 }],
    [{ ...word, dueDate: '2026-02-30' }], [{ ...word, dueDate: '2026-10-31' }],
    [word, { ...word }], Array(10001).fill(word),
  ]) assert.equal(validateVocabularyItems(invalid), false)
})
