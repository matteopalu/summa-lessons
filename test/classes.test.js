// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { answer, clues, command, newClass, ownAnswers, publicView } from '../server/classes.js'
import { env } from '../server/config.js'
import { readCourses } from '../server/lessons.js'
import { tally } from '../shared/results.js'

const courses = readCourses(env.coursesDir)
const start = (id) => {
  const course = courses.find((c) => c.id === id)
  const klass = newClass({ name: '3B', courseId: id, rosterText: 'Ada\nBruno\nAda\n' })
  return {
    klass,
    run: (type, payload) => command(klass, course, type, payload),
    say: (student, activityId, value) => answer(klass, course, student, { activityId, value }),
    view: () => publicView(klass, course),
  }
}

test('a point marked in lesson 1 comes back in lesson 2, next to the new one', () => {
  const { klass, run, say, view } = start('who-is-matthew')
  assert.equal(klass.students.length, 2)
  run('start', { lesson: 0 })
  run('go', { step: 1 })
  for (const bad of [null, 'x', {}, { x: 2, y: 0 }, { x: '0.1', y: 0.1 }]) assert.ok(say('s1', 'first-look', bad).error)
  assert.ok(say('s1', 'first-look', { x: 0.3, y: 0.4, comment: ' his hand ', extra: 1 }).ok)
  run('go', { step: 2 })
  assert.ok(say('s1', 'first-look', { x: 0.1, y: 0.1 }).error, 'the class has moved on')
  assert.ok(say('s1', 'sure-before', 'Very').error)
  assert.ok(say('s1', 'sure-before', 'Very sure').ok)
  run('end')
  assert.equal(view().activity, undefined)

  run('start', { lesson: 1 })
  assert.deepEqual(ownAnswers(klass, 's1'), { 'first-look': { x: 0.3, y: 0.4, comment: 'his hand' }, 'sure-before': 'Very sure' })
  assert.deepEqual(ownAnswers(klass, 's2'), {})
  run('go', { step: 2 })
  say('s1', 'second-look', { x: 0.2, y: 0.5 })
  run('go', { step: 4 })
  const { result, activity } = view()
  assert.deepEqual(result.points, [[{ x: 0.3, y: 0.4 }], [{ x: 0.2, y: 0.5 }]], 'points only, without the comments')
  assert.deepEqual(result.sets.map((s) => s.name), ['Lesson 1', 'Lesson 2'])
  assert.deepEqual(clues(klass, activity), ['his hand'])
})

test('numbers measured in two lessons are compared', () => {
  const { run, say, view } = start('bean-plants')
  run('start', { lesson: 0 })
  run('go', { step: 1 })
  for (const bad of [-1, 500, '9', NaN]) assert.ok(say('s1', 'height-week-1', bad).error)
  say('s1', 'height-week-1', 4)
  say('s2', 'height-week-1', 7)
  run('end')
  run('start', { lesson: 1 })
  say('s1', 'height-week-2', 12)
  run('go', { step: 2 })
  assert.deepEqual(view().result.rows.map((r) => r.values), [[50, 0], [50, 0], [0, 100], [0, 0]])
})

test('every number falls in one group only', () => {
  const rows = tally({ type: 'number' }, { a: 1, b: 10, c: 10.5, d: 20, e: 30, f: 31 }, [10, 20, 30])
  assert.deepEqual(rows.map((r) => r.count), [2, 2, 1, 1])
})
