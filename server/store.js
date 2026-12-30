// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
// One JSON file per class instead of a database: deleting a class means deleting a file.
// The file lasts for the whole course, so the answers of one lesson are still there in the next.
// Classes live in memory while in use; changes are written within 100 ms, grouped, so a burst of
// answers becomes a single write. (From Future Compass, see technical_decisions.md.)

import { existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs'
import { rename, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { env } from './config.js'
import { log } from './log.js'

const classes = new Map()
const timers = new Map()
const writing = new Map()
const CODE = /^[a-z0-9-]{3,40}$/

mkdirSync(env.dataDir, { recursive: true })
const fileOf = (code) => path.join(env.dataDir, `${code}.json`)

export function get(code) {
  if (typeof code !== 'string' || !CODE.test(code)) return null
  if (classes.has(code)) return classes.get(code)
  if (!existsSync(fileOf(code))) return null
  try {
    const klass = JSON.parse(readFileSync(fileOf(code), 'utf8'))
    classes.set(code, klass)
    return klass
  } catch (e) {
    log('store.read-error', { type: e.name })
    return null
  }
}

export function list() {
  return readdirSync(env.dataDir)
    .filter((f) => f.endsWith('.json'))
    .map((f) => get(f.slice(0, -5)))
    .filter(Boolean)
}

async function write(klass) {
  // Write to a temporary file and rename it: a crash mid-write never leaves a broken file.
  const tmp = `${fileOf(klass.code)}.tmp`
  await writeFile(tmp, JSON.stringify(klass))
  await rename(tmp, fileOf(klass.code))
}

/** Writes of the same class wait for each other: two at once would use the same temporary file. */
function queueWrite(klass) {
  const next = (writing.get(klass.code) ?? Promise.resolve())
    // A class deleted in the meantime must not come back.
    .then(() => (classes.get(klass.code) === klass ? write(klass) : undefined))
    .catch((e) => log('store.write-error', { type: e.code ?? e.name }))
  writing.set(klass.code, next)
}

export function save(klass) {
  classes.set(klass.code, klass)
  clearTimeout(timers.get(klass.code))
  timers.set(
    klass.code,
    setTimeout(() => {
      timers.delete(klass.code)
      queueWrite(klass)
    }, 100),
  )
}

/** Writes what is still waiting: called when the server is asked to stop. */
export async function flush() {
  for (const [code, timer] of timers) {
    clearTimeout(timer)
    timers.delete(code)
    queueWrite(classes.get(code))
  }
  await Promise.all(writing.values())
}

export async function remove(code) {
  clearTimeout(timers.get(code))
  timers.delete(code)
  classes.delete(code)
  await writing.get(code)
  writing.delete(code)
  await rm(fileOf(code), { force: true })
}
