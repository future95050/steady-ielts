import test from 'node:test'
import assert from 'node:assert/strict'
import { weeklyPlans, buildSchedule, dateInShanghai, addDays, formatICS } from '../src/lib/planner.ts'

test('every core and optional study day fits 60/90 minute budgets', () => {
  const ids = new Set()
  assert.equal(weeklyPlans.length, 6)
  for (const week of weeklyPlans) {
    assert.equal(week.days.filter(d => d.kind === 'core').length, 3)
    assert.equal(week.days.filter(d => d.kind === 'optional').length, 2)
    for (const day of week.days) {
      assert.equal(day.tasks.reduce((s,t) => s+t.minutes60,0), 60, `${week.week}-${day.weekday} 60`)
      assert.equal(day.tasks.reduce((s,t) => s+t.minutes90,0), 90, `${week.week}-${day.weekday} 90`)
      for (const task of day.tasks) { assert.ok(!ids.has(task.id)); ids.add(task.id) }
    }
  }
})
test('schedule is exactly 42 dates with fixed days and no invented start', () => {
  assert.throws(() => buildSchedule(''))
  assert.throws(() => buildSchedule('2026-12-01'))
  assert.throws(() => buildSchedule('2026-02-30'))
  const schedule = buildSchedule('2026-11-30')
  assert.equal(schedule.length,42)
  assert.equal(schedule[0].date,'2026-11-30')
  assert.equal(schedule[41].date,'2027-01-10')
  assert.equal(schedule.filter(d => d.kind === 'core').length,18)
  assert.equal(schedule.filter(d => d.kind === 'optional').length,12)
  assert.equal(schedule.filter(d => d.kind === 'rest').length,12)
  assert.ok(schedule.filter(d=>d.kind==='rest').every(d=>d.tasks.length===0 && [0,5].includes(d.weekday)))
  assert.equal(schedule[1].tasks[1].material,'剑18 Test 1 Listening')
})
test('Shanghai date and day arithmetic cross month/year without timezone drift', () => {
  assert.equal(dateInShanghai(new Date('2026-11-28T16:01:00Z')),'2026-11-29')
  assert.equal(dateInShanghai(new Date('2026-11-28T15:59:00Z')),'2026-11-28')
  assert.equal(addDays('2026-12-31',1),'2027-01-01')
  assert.equal(addDays('2028-02-28',1),'2028-02-29')
})
test('calendar exports only selected days, valid UTC times, alarms, folded UTF8 lines', () => {
  const schedule = buildSchedule('2026-11-30')
  const ics = formatICS(schedule,'20:30',false)
  assert.equal(ics.match(/BEGIN:VEVENT/g).length,18)
  assert.equal(ics.match(/BEGIN:VALARM/g).length,18)
  assert.match(ics,/DTSTART:20261201T123000Z/)
  assert.match(ics,/DTEND:20261201T133000Z/)
  assert.match(formatICS(schedule,'20:30',false,90),/DTEND:20261201T140000Z/)
  assert.match(ics,/TRIGGER:PT0S/)
  assert.ok(ics.split('\r\n').every(line => Buffer.byteLength(line,'utf8')<=75))
  assert.equal(formatICS(schedule,'20:30',true).match(/BEGIN:VEVENT/g).length,30)
  assert.match(formatICS(schedule,'00:05',false),/DTSTART:20261130T160500Z/)
  assert.throws(()=>formatICS(schedule,'24:00',false))
})
