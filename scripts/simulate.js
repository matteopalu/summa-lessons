// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
// npm run simulate: a class of 18 invented students follows "Who is Matthew?" on a running server.
// It checks that the answers of lesson 1 are found again in lesson 2.
//   SUMMA_URL (default http://localhost:4001), CONSOLE_PASSWORD (default "summa")

import assert from 'node:assert/strict'
import { io } from 'socket.io-client'
import { COURSE, STUDENTS } from './invented-class.js'

const URL = process.env.SUMMA_URL ?? 'http://localhost:4001'
const password = process.env.CONSOLE_PASSWORD || 'summa'
const open = (auth) =>
  new Promise((resolve, reject) => {
    const socket = io(URL, { auth, forceNew: true })
    socket.data = {}
    for (const event of ['view', 'me']) socket.on(event, (value) => (socket.data[event] = value))
    socket.on('connect', () => resolve(socket))
    socket.on('connect_error', reject)
  })
const send = async (socket, event, data) => {
  const reply = await socket.timeout(5000).emitWithAck(event, data)
  assert.ok(!reply.error, `${event}: ${reply.error}`)
  return reply
}
const settle = () => new Promise((r) => setTimeout(r, 400))

const teacher = await open({ role: 'console', password })
const { code } = await send(teacher, 'create', { name: 'Simulated class', courseId: COURSE, rosterText: STUDENTS.map((s) => s.name).join('\n') })
const run = (type, payload) => send(teacher, 'command', { code, type, payload })
const devices = STUDENTS.map(() => crypto.randomUUID())
const enter = () => Promise.all(devices.map((device) => open({ role: 'student', code, device })))
const answerAll = (activityId) => Promise.all(students.map((s, i) => send(s, 'answer', { activityId, value: STUDENTS[i].answers[activityId] })))
const view = () => students[0].data.view

let students = await enter()
await Promise.all(students.map((s, i) => send(s, 'claim', { studentId: `s${i + 1}` })))
await run('start', { lesson: 0 })
await run('go', { step: 1 })
await answerAll('first-look')
await run('go', { step: 2 })
await answerAll('sure-before')
await run('go', { step: 3 })
await settle()
assert.equal(view().result.points[0].length, STUDENTS.length)
assert.ok(!JSON.stringify(view()).includes(STUDENTS[0].answers['first-look'].comment), 'comments never reach the students')
await run('end')
students.forEach((s) => s.disconnect())
console.log(`Lesson 1: ${students.length} students marked the painting and left.`)

students = await enter()
await run('start', { lesson: 1 })
await settle()
students.forEach((s, i) => {
  const { answers } = STUDENTS[i]
  assert.deepEqual(s.data.me.answers, { 'first-look': answers['first-look'], 'sure-before': answers['sure-before'] })
})
console.log('Lesson 2: each student found their own point and their own words again.')
await run('go', { step: 2 })
await answerAll('second-look')
await run('go', { step: 3 })
await answerAll('sure-after')
await run('go', { step: 4 })
await settle()
assert.deepEqual(view().result.points.map((p) => p.length), [STUDENTS.length, STUDENTS.length])
await run('go', { step: 5 })
await settle()
for (const { label, values } of view().result.rows) console.log(`  ${label.padEnd(14)} before ${String(values[0]).padStart(2)}%   after ${String(values[1]).padStart(2)}%`)

if (!process.argv.includes('--keep')) await send(teacher, 'delete', { code })
students.forEach((s) => s.disconnect())
teacher.disconnect()
