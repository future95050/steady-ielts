import test from 'node:test'
import assert from 'node:assert/strict'
import { defaultData, emptyLog, validateData, validDate } from '../src/lib/storage.ts'

test('empty backup and fully populated check-in round trip', () => {
  assert.ok(validateData(defaultData))
  const d = structuredClone(defaultData)
  d.settings.startDate = '2026-11-30'
  d.logs['2026-12-01'] = { ...emptyLog('2026-12-01'), minutes: 60, listeningCorrect: 25, listeningTotal: 40, completed: ['w1-d2-vocab'] }
  assert.ok(validateData(JSON.parse(JSON.stringify(d))))
})
test('invalid import never accepts incomplete or inconsistent scores', () => {
  const d = structuredClone(defaultData)
  d.logs['2026-12-01'] = { ...emptyLog('2026-12-01'), readingCorrect: 14, readingTotal: 13 }
  assert.equal(validateData(d), false)
  d.logs['2026-12-01'].readingCorrect = null
  assert.equal(validateData(d), false)
  d.logs['2026-12-01'].readingTotal = null
  assert.ok(validateData(d))
  d.logs['2026-12-01'].minutes = -1
  assert.equal(validateData(d), false)
})
test('reject malformed or mismatched dates and unsafe shapes', () => {
  assert.equal(validDate('2026-02-29'), false)
  assert.equal(validDate('2028-02-29'), true)
  assert.equal(validateData(null), false)
  assert.equal(validateData({ version: 1 }), false)
  const d = structuredClone(defaultData)
  d.settings.startDate = '2026-12-01'
  assert.equal(validateData(d), false, 'must be Monday')
  d.settings.startDate = '2026-11-30'
  d.settings.reminderTime = '25:10'
  assert.equal(validateData(d), false)
  d.settings.reminderTime = '20:30'
  d.logs['2026-12-01'] = emptyLog('2026-12-02')
  assert.equal(validateData(d), false)
})
test('check-ins preserve their selected task duration for historical completion', () => {
  const d = structuredClone(defaultData)
  d.logs['2026-12-01'] = { ...emptyLog('2026-12-01'), planMinutes:90 }
  assert.ok(validateData(d))
  d.logs['2026-12-01'].planMinutes = 75
  assert.equal(validateData(d),false)
})
