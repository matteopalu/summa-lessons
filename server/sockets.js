// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
// Real-time channel. The server holds the state; every screen receives it whole when it connects or
// reconnects, so a lost connection never leaves a screen behind. (Adapted from Future Compass.)
//
// Three kinds of screen: "student" (link of the class), "console" and "board" (teacher's password).
// Rooms: "s:CODE" students, "b:CODE" boards, "c:CODE" consoles.
//
// Names: each browser sends a random "device" id. The first device that picks a name keeps it: it comes
// back to it by itself in the next lesson, while the others see it as taken. The teacher can free a name.

import { env } from './config.js'
import { answer, clues, command, newClass, ownAnswers, publicView } from './classes.js'
import * as courses from './courses.js'
import { describe } from './lessons.js'
import { log } from './log.js'
import * as store from './store.js'

const DEVICE = /^[\w-]{8,64}$/

/** Anyone can send anything from a browser: bad data becomes an empty object, an error never stops the server. */
function listen(socket, event, handler) {
  socket.on(event, async (data, ack) => {
    const reply = typeof ack === 'function' ? ack : () => {}
    try {
      await handler(data && typeof data === 'object' ? data : {}, reply)
    } catch (e) {
      log('socket.error', { event, error: e.name })
      reply({ error: 'Something went wrong on the server.' })
    }
  })
}

export function attachSockets(io) {
  const online = new Map() // code → Map(student id → socket id)
  const waiting = new Map()
  const onlineOf = (code) => online.get(code) ?? online.set(code, new Map()).get(code)
  const usable = (id) => {
    const course = courses.get(id)
    return course && !course.errors.length ? course : null
  }

  /** The class and its course, or null if either is missing (or its files now contain errors). */
  const load = (code) => {
    const klass = store.get(code)
    const course = klass && usable(klass.courseId)
    return course ? { klass, course } : null
  }

  const roster = (klass) => klass.students.map(({ id, name }) => ({ id, name, taken: Boolean(klass.claims[id]) }))

  // The console sees who has answered, never what each one answered.
  const consoleState = ({ klass, course }) => {
    const view = publicView(klass, course)
    const given = klass.answers[view.activity?.id] ?? {}
    return {
      code: klass.code,
      view,
      clues: clues(klass, view.activity),
      lessons: course.lessons.map((l, i) => ({
        title: l.title,
        held: klass.done.includes(i),
        activities: l.activities.map(({ type, title }) => ({ type, title })),
      })),
      students: klass.students.map((s) => ({
        ...s,
        taken: Boolean(klass.claims[s.id]),
        online: onlineOf(klass.code).has(s.id),
        answered: s.id in given,
      })),
    }
  }

  const me = (klass, studentId) => ({
    id: studentId,
    name: klass.students.find((s) => s.id === studentId).name,
    answers: ownAnswers(klass, studentId),
  })

  // Consoles and boards get at most 4 updates per second, even when the whole class answers together.
  const refreshTeacher = (code) => {
    if (waiting.has(code)) return
    waiting.set(
      code,
      setTimeout(() => {
        waiting.delete(code)
        const found = load(code)
        if (!found) return
        const state = consoleState(found)
        io.to(`c:${code}`).emit('state', state)
        io.to(`b:${code}`).emit('view', state.view)
      }, 250),
    )
  }

  const refreshAll = ({ klass, course }) => {
    io.to(`s:${klass.code}`).emit('view', publicView(klass, course))
    refreshTeacher(klass.code)
  }

  io.use((socket, next) => {
    const { role, code, password, device } = socket.handshake.auth ?? {}
    if (role === 'student') {
      if (!load(code) || !DEVICE.test(device ?? '')) return next(new Error('link'))
      Object.assign(socket.data, { role, code, device })
      return next()
    }
    if (role !== 'console' && role !== 'board') return next(new Error('link'))
    if (!env.consolePassword || password !== env.consolePassword) return next(new Error('password'))
    if (role === 'board' && !load(code)) return next(new Error('link'))
    Object.assign(socket.data, { role, code })
    next()
  })

  io.on('connection', (socket) => ({ student: studentSocket, board: boardSocket, console: consoleSocket })[socket.data.role](socket))

  function boardSocket(socket) {
    const { klass, course } = load(socket.data.code)
    socket.join(`b:${klass.code}`)
    socket.emit('view', publicView(klass, course))
  }

  function studentSocket(socket) {
    const { code, device } = socket.data
    const { klass, course } = load(code)

    const claim = (current, studentId) => {
      if (!current.students.some((s) => s.id === studentId)) return { error: 'This name is not on the list.' }
      const owner = current.claims[studentId]
      if (owner && owner !== device) return { error: 'This name is already taken.' }
      // One name per browser: choosing another one frees the first.
      for (const [id, d] of Object.entries(current.claims)) if (d === device && id !== studentId) delete current.claims[id]
      if (socket.data.studentId) onlineOf(code).delete(socket.data.studentId)
      current.claims[studentId] = device
      store.save(current)
      socket.data.studentId = studentId
      onlineOf(code).set(studentId, socket.id)
      socket.emit('me', me(current, studentId))
      io.to(`s:${code}`).emit('roster', roster(current))
      refreshTeacher(code)
      return { ok: true }
    }

    socket.join(`s:${code}`)
    socket.emit('view', publicView(klass, course))
    const mine = Object.keys(klass.claims).find((id) => klass.claims[id] === device)
    if (mine) claim(klass, mine)
    else {
      socket.emit('roster', roster(klass))
      socket.emit('me', null)
    }

    listen(socket, 'claim', ({ studentId }, reply) => {
      const found = load(code)
      reply(found ? claim(found.klass, studentId) : { error: 'This class no longer exists.' })
    })

    listen(socket, 'answer', (data, reply) => {
      const found = load(code)
      const { studentId } = socket.data
      if (!found) return reply({ error: 'This class no longer exists.' })
      if (!studentId || found.klass.claims[studentId] !== device) return reply({ error: 'Choose your name first.' })
      const outcome = answer(found.klass, found.course, studentId, data)
      if (outcome.ok) {
        store.save(found.klass)
        socket.emit('me', me(found.klass, studentId))
        refreshTeacher(code)
      }
      reply(outcome)
    })

    socket.on('disconnect', () => {
      const { studentId } = socket.data
      if (studentId && onlineOf(code).get(studentId) === socket.id) onlineOf(code).delete(studentId)
      refreshTeacher(code)
    })
  }

  function consoleSocket(socket) {
    listen(socket, 'home', (_, reply) =>
      reply({
        courses: courses.list().map(({ id, title, own, lessons, errors }) => ({ id, title, own, lessons: lessons.length, errors: errors.map(describe) })),
        classes: store
          .list()
          .toSorted((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map((c) => ({ code: c.code, courseId: c.courseId, name: c.name, course: courses.get(c.courseId)?.title ?? c.courseId, held: c.done.length, students: c.students.length })),
      }),
    )

    listen(socket, 'create', ({ name, courseId, rosterText }, reply) => {
      if (![name, rosterText].every((v) => typeof v === 'string' && v.trim())) return reply({ error: 'Write the name of the class and at least one student.' })
      if (!usable(courseId)) return reply({ error: 'This course cannot be used: check its files.' })
      const klass = newClass({ name, courseId, rosterText })
      store.save(klass)
      reply({ code: klass.code })
    })

    listen(socket, 'watch', ({ code }, reply) => {
      const found = load(code)
      if (!found) return reply({ error: 'Class not found, or its course contains errors.' })
      socket.join(`c:${code}`)
      reply(consoleState(found))
    })

    listen(socket, 'delete', async ({ code }, reply) => {
      await store.remove(code)
      online.delete(code)
      io.in(`s:${code}`).disconnectSockets()
      io.in(`b:${code}`).disconnectSockets()
      reply({ ok: true })
    })

    // ---- Writing courses

    const classesOf = (id) => store.list().filter((c) => c.courseId === id)

    listen(socket, 'course', ({ id }, reply) => {
      const course = courses.get(id)
      reply(course ? { course: courses.forEditing(course) } : { error: 'Course not found.' })
    })
    listen(socket, 'new-course', ({ title }, reply) => reply(courses.create(title)))
    listen(socket, 'copy-course', ({ id }, reply) => reply(courses.copy(id)))
    listen(socket, 'save-course', (data, reply) => {
      const outcome = courses.save(data, classesOf(data.id))
      if (!outcome.error) for (const { code } of classesOf(data.id)) refreshTeacher(code)
      reply(outcome)
    })
    listen(socket, 'delete-course', ({ id }, reply) => {
      const [klass] = classesOf(id)
      reply(klass ? { error: `${klass.name} uses this course: delete the class first.` } : courses.remove(id))
    })

    listen(socket, 'command', ({ code, type, payload }, reply) => {
      const found = load(code)
      if (!found) return reply({ error: 'Class not found.' })
      const outcome = command(found.klass, found.course, type, payload)
      if (outcome.ok) {
        store.save(found.klass)
        if (type === 'release') {
          for (const s of io.sockets.sockets.values()) {
            if (s.data.code !== code || s.data.studentId !== payload.studentId) continue
            onlineOf(code).delete(payload.studentId)
            s.data.studentId = null
            s.emit('me', null)
          }
          io.to(`s:${code}`).emit('roster', roster(found.klass))
        }
        refreshAll(found)
      }
      reply(outcome)
    })
  }
}
