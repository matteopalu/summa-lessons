// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { buildCourse, describe } from '../server/lessons.js'

const read = (name) => ({ name, text: readFileSync(new URL(`../courses/who-is-matthew/${name}`, import.meta.url), 'utf8') })
const one = read('1-first-look.yaml')
const two = read('2-light-and-hands.yaml')
const errorsOf = (...files) => buildCourse('test', files, ['calling-of-saint-matthew.jpg']).errors.map(describe)
const lesson = (activities) => ({ name: 'l.yaml', text: `title: Test\nactivities:\n${activities}` })

test('the sample course has no errors', () => assert.deepEqual(errorsOf(one, two), []))

test('data nobody has collected is reported with file and line', () => {
  const [error] = errorsOf(two)
  assert.match(error, /^2-light-and-hands\.yaml, line 7: .*"first-look", but no earlier activity collects it/)
})

test('a chart cannot come before its question', () => {
  const [error] = errorsOf(lesson('  - bars: Chart\n    data: a\n  - choice: Question\n    id: a\n    options: [x, y]\n'))
  assert.match(error, /line 3: .*no earlier activity/)
})

test('the same id twice, a missing id, an unknown type', () => {
  const twice = '  - choice: Q\n    id: a\n    options: [x, y]\n'
  assert.match(errorsOf(lesson(twice + twice))[0], /already used/)
  assert.match(errorsOf(lesson('  - number: Q\n'))[0], /needs an id/)
  assert.match(errorsOf(lesson('  - quiz: Q\n'))[0], /exactly one type/)
})

test('missing options, empty items and broken text are reported, not thrown', () => {
  assert.match(errorsOf(lesson('  - choice: Q\n    id: a\n'))[0], /at least two options/)
  assert.match(errorsOf(lesson('  -\n'))[0], /must start with its type/)
  assert.equal(errorsOf({ name: 'l.yaml', text: 'title: "open\nactivities: [' }).length > 0, true)
  assert.equal(errorsOf({ name: 'l.yaml', text: '' }).length > 0, true)
})

test('an image must exist and be described', () => {
  assert.match(errorsOf(lesson('  - slide: S\n    image: nothing.jpg\n    alt: x\n'))[0], /not in the folder/)
  assert.match(errorsOf(lesson('  - mark: S\n    id: a\n    image: calling-of-saint-matthew.jpg\n'))[0], /needs "alt"/)
})

test('data is shown only in ways that fit it', () => {
  const ask = '  - choice: Q\n    id: a\n    options: [x, y]\n  - choice: Q2\n    id: b\n    options: [x, z]\n  - number: N\n    id: n\n'
  assert.match(errorsOf(lesson(`${ask}  - picture: P\n    data: a\n`))[0], /points marked on an image/)
  assert.match(errorsOf(lesson(`${ask}  - compare: C\n    data: [a, b]\n`))[0], /different answers/)
  assert.match(errorsOf(lesson(`${ask}  - compare: C\n    data: a\n`))[0], /two sets of data/)
  assert.match(errorsOf(lesson(`${ask}  - bars: B\n    data: n\n`))[0], /needs groups/)
  assert.deepEqual(errorsOf(lesson(`${ask}  - compare: C\n    data: a\n    with:\n      name: The city\n      percent: { x: 40, y: 60 }\n`)), [])
})
