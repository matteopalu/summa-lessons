// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
// One Node server: it serves the pages and the real-time channel. It makes no requests to other services.

import { existsSync, readFileSync } from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'
import { timingSafeEqual } from 'node:crypto'
import express from 'express'
import { Server } from 'socket.io'
import { env, ROOT_DIR } from './config.js'
import * as courses from './courses.js'
import { describe } from './lessons.js'
import { log } from './log.js'
import { attachSockets } from './sockets.js'
import { flush } from './store.js'

for (const { own, errors } of courses.list()) if (!own) for (const e of errors) console.error(`Lesson error · ${describe(e)}`)

const app = express()
const DIST = path.join(ROOT_DIR, 'dist')
app.disable('x-powered-by')
// The images of the lessons, and no other file of their folders.
app.get('/media/:course/:file', (req, res) => {
  const { course, file } = req.params
  if (!courses.get(course)?.images.has(file)) return res.status(404).end()
  res.sendFile(file, { root: courses.get(course).folder, maxAge: '1h' })
})

// An image added by the teacher with the form. The password travels in a header, encoded because headers are plain ASCII.
const isTeacher = (req, res, next) => {
  const given = Buffer.from(String(req.get('x-console-password') ?? ''))
  const right = Buffer.from(encodeURIComponent(env.consolePassword))
  if (env.consolePassword && given.length === right.length && timingSafeEqual(given, right)) return next()
  res.status(401).json({ error: 'Open the console again.' })
}
app.post('/api/courses/:id/images', isTeacher, express.raw({ type: () => true, limit: '10mb' }), (req, res) => {
  res.json(courses.addImage(req.params.id, String(req.query.name ?? ''), req.body))
})
app.use('/api', (error, _req, res, _next) => {
  res.status(error.status ?? 500).json({ error: error.type === 'entity.too.large' ? 'This image is larger than 10 MB.' : 'The image could not be saved.' })
})
for (const [address, file] of [['/licence', 'LICENSE'], ['/notice', 'NOTICE']]) {
  app.get(address, (_req, res) => res.type('text/plain; charset=utf-8').send(readFileSync(path.join(ROOT_DIR, file))))
}
if (existsSync(DIST)) {
  app.use(express.static(DIST, { index: false, maxAge: '1h' }))
  app.get('/{*path}', (_req, res) => res.sendFile(path.join(DIST, 'index.html')))
}

const server = createServer(app)
attachSockets(new Server(server))
server.listen(env.port, () => {
  log('server.started', { port: env.port, courses: courses.list().length })
  if (!env.consolePassword) log('server.warning', { console: 'CONSOLE_PASSWORD is missing: the console cannot be opened' })
})

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, async () => {
    await flush()
    process.exit(0)
  })
}
