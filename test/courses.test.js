// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { test } from 'node:test'

process.env.DATA_DIR = mkdtempSync(path.join(tmpdir(), 'summa-test-'))
const courses = await import('../server/courses.js')

const edit = (id) => courses.forEditing(courses.get(id))
const save = (id, change, classes = []) => {
  const draft = structuredClone(edit(id))
  change(draft)
  return courses.save(draft, classes)
}
const klass = (over) => ({ name: '3B', lesson: null, done: [0], answers: { 'choice-1': { s1: 'Yes' } }, ...over })
const question = { choice: 'Do you agree?', id: 'choice-1', options: ['Yes', 'No'] }

test('a course written with the form becomes text files that can be used', () => {
  const { id } = courses.create('Città e fiumi!')
  assert.match(id, /^citta-e-fiumi-/)
  assert.equal(edit(id).problems.length, 1, 'a lesson without activities is still to complete')
  const saved = save(id, (c) => {
    c.lessons[0].activities = [{ ...question, unknown: 'x' }]
    c.lessons.push({ title: 'Later', activities: [{ bars: 'Us', data: ['choice-1'] }] })
  })
  assert.deepEqual([saved.problems, saved.revision], [[], 2])
  const file = readFileSync(path.join(courses.get(id).folder, 'lesson-02.yaml'), 'utf8')
  assert.equal(file, 'course: Città e fiumi!\ntitle: Later\nactivities:\n  - bars: Us\n    data: choice-1\n')
  assert.ok(!('unknown' in edit(id).lessons[0].activities[0]))
})

test('a draft is saved and says what is missing, activity by activity', () => {
  const { id } = courses.create('Draft')
  const { problems } = save(id, (c) => (c.lessons[0].activities = [{ choice: '', id: 'choice-1', options: ['', ''] }, { bars: 'Us', data: ['choice-1'] }, { mark: 'Where?', id: 'mark-1' }]))
  assert.deepEqual([...new Set(problems.map((p) => p.activity))], [0, 2])
})

test('samples cannot be changed, their copies can', () => {
  assert.ok(save('who-is-matthew', () => {}).error)
  assert.ok(courses.remove('who-is-matthew').error)
  const { id } = courses.copy('who-is-matthew')
  assert.deepEqual(edit(id).problems, [])
  assert.deepEqual(edit(id).lessons.map((l) => l.activities.length), [4, 7])
  assert.ok(courses.remove(id).ok)
  assert.equal(courses.get(id), undefined)
})

test('what gives a meaning to collected answers cannot change, the words can', () => {
  const { id } = courses.create('Used')
  save(id, (c) => (c.lessons = [{ title: 'One', activities: [question] }, { title: 'Two', activities: [] }]))
  const refused = (change, over) => assert.ok(save(id, change, [klass(over)]).error)
  refused((c) => (c.lessons[0].activities[0].options = ['Yes', 'Maybe']))
  refused((c) => (c.lessons[0].activities = []))
  refused((c) => c.lessons.pop())
  refused((c) => (c.lessons[1].title = 'New'), { lesson: 1 })
  assert.ok(!save(id, (c) => (c.lessons[0].activities[0].choice = 'Do you still agree?'), [klass()]).error)
  assert.ok(!save(id, (c) => c.lessons.push({ title: 'Three', activities: [] }), [klass()]).error, 'the next lessons can be written during the course')
})

test('two windows do not overwrite each other', () => {
  const { id } = courses.create('Twice')
  const old = structuredClone(edit(id))
  save(id, (c) => (c.title = 'First window'))
  assert.match(courses.save({ ...old, title: 'Second window' }, []).error, /another window/)
})

test('only real images are accepted, and names stay inside the folder', () => {
  const { id } = courses.create('Images')
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0])
  assert.equal(courses.addImage(id, '../../Le mie Foto.PNG', png).file, 'le-mie-foto.png')
  assert.equal(courses.addImage(id, 'le-mie-foto.png', png).file, 'le-mie-foto-2.png')
  assert.ok(courses.addImage(id, 'page.png', Buffer.from('<script>')).error)
  assert.ok(courses.addImage('who-is-matthew', 'x.png', png).error)
})
