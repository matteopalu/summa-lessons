// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
// The courses in use. The samples come with the program and cannot be changed: a teacher makes a copy, or a new
// course, and writes it with the form. Those are saved in the data folder as the same text files.

import { randomBytes } from 'node:crypto'
import { copyFileSync, mkdirSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { stringify } from 'yaml'
import { COLLECT, typesIn } from '../shared/activities.js'
import { env } from './config.js'
import { IMAGE, readCourse, readCourses } from './lessons.js'

const OWN = path.join(env.dataDir, 'courses')
const MAX_LESSONS = 20
const MAX_ACTIVITIES = 40
const MAX_IMAGES = 60

const all = new Map()
const keep = (course, own, revision = 1) => {
  all.set(course.id, { ...course, own, revision })
  return all.get(course.id)
}

mkdirSync(OWN, { recursive: true })
for (const course of readCourses(env.coursesDir)) keep(course, false)
for (const course of readCourses(OWN)) keep(course, true)

export const get = (id) => all.get(id)
export const list = () => [...all.values()].toSorted((a, b) => a.title.localeCompare(b.title))

export const slug = (text, fallback) =>
  text.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || fallback

// ---- From the form to the file. Only the fields each type knows are kept.

const text = (max) => (v) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : undefined)
const number = (v) => (Number.isFinite(v) ? v : undefined)
/** A list, or a single value written without brackets. */
const listOf = (read, max) => (v) => {
  const items = [v].flat().map(read).filter((x) => x !== undefined).slice(0, max)
  return items.length ? items : undefined
}
const figures = (v) =>
  v && typeof v === 'object'
    ? { name: text(60)(v.name) ?? '', source: text(200)(v.source), percent: Object.fromEntries(Object.entries(v.percent ?? {}).filter(([, n]) => Number.isFinite(n)).slice(0, 12)) }
    : undefined

const image = { image: text(100), alt: text(300) }
const FIELDS = {
  slide: { ...image, text: text(1200) },
  choice: { id: text(60), options: listOf(text(80), 12) },
  number: { id: text(60), unit: text(20), min: number, max: number },
  mark: { id: text(60), ...image, comment: text(200) },
  bars: { data: listOf(text(60), 1), groups: listOf(number, 12) },
  compare: { data: listOf(text(60), 2), groups: listOf(number, 12), with: figures },
  mine: { data: listOf(text(60), 10) },
  picture: { data: listOf(text(60), 2) },
}

function cleanActivity(raw) {
  const [type] = raw && typeof raw === 'object' ? typesIn(raw) : []
  if (!type) return null
  const activity = { [type]: text(200)(raw[type]) ?? '' }
  for (const [name, read] of Object.entries(FIELDS[type])) {
    const value = read(raw[name])
    if (value !== undefined) activity[name] = value
  }
  // One source is written as a word, not as a list: easier to read in the file.
  if (activity.data?.length === 1) [activity.data] = activity.data
  return activity
}

const cleanLesson = ({ title, activities }) => ({
  title: text(120)(title) ?? '',
  activities: (Array.isArray(activities) ? activities : []).slice(0, MAX_ACTIVITIES).map(cleanActivity).filter(Boolean),
})

function write(id, title, lessons, revision) {
  const folder = path.join(OWN, id)
  mkdirSync(folder, { recursive: true })
  const names = lessons.map((_, i) => `lesson-${String(i + 1).padStart(2, '0')}.yaml`)
  lessons.forEach((lesson, i) => {
    const file = path.join(folder, names[i])
    // Written aside and then renamed: a crash never leaves half a lesson.
    writeFileSync(`${file}.tmp`, stringify({ course: title, ...lesson }, { lineWidth: 100 }))
    renameSync(`${file}.tmp`, file)
  })
  for (const f of readdirSync(folder)) if (/\.ya?ml$/.test(f) && !names.includes(f)) rmSync(path.join(folder, f))
  return keep(readCourse(OWN, id), true, revision)
}

// ---- What the form can do

/** The course as the form needs it: the lessons as written, and what is still to complete. */
export function forEditing(course) {
  return {
    id: course.id,
    title: course.title,
    own: course.own,
    revision: course.revision,
    images: [...course.images],
    lessons: course.lessons.map(({ title, raw }) => ({ title, activities: raw })),
    problems: course.errors.map(({ lesson, activity, message, form }) => ({ lesson, activity, message: form ?? message })),
  }
}

export function create(title) {
  const name = text(120)(title)
  if (!name) return { error: 'Write the title of the course.' }
  const id = `${slug(name, 'course')}-${randomBytes(2).toString('hex')}`
  return { id: write(id, name, [{ title: 'Lesson 1', activities: [] }], 1).id }
}

export function copy(id) {
  const course = get(id)
  if (!course) return { error: 'Course not found.' }
  const copyId = `${slug(course.title, 'course')}-${randomBytes(2).toString('hex')}`
  const folder = path.join(OWN, copyId)
  mkdirSync(folder, { recursive: true })
  for (const name of course.images) copyFileSync(path.join(course.folder, name), path.join(folder, name))
  const lessons = course.lessons.map(({ title, raw }) => cleanLesson({ title, activities: raw }))
  return { id: write(copyId, `${course.title} (copy)`, lessons, 1).id }
}

/**
 * Why a change cannot be saved, or null. The wording can always change; what gives a meaning to the answers
 * already collected (options, unit, image, lesson) cannot.
 */
function conflict(course, lessons, classes) {
  const place = (list) => new Map(list.flatMap(({ activities }, lesson) => activities.filter((a) => a.id).map((a) => [a.id, { lesson, a }])))
  const before = course.lessons.map(({ title, raw }) => cleanLesson({ title, activities: raw }))
  const [was, is] = [place(before), place(lessons)]
  const meaning = ({ lesson, a }) => JSON.stringify([lesson, typesIn(a)[0], a.options, a.unit, a.image])
  for (const klass of classes) {
    if (klass.lesson !== null && JSON.stringify(before[klass.lesson]) !== JSON.stringify(lessons[klass.lesson])) {
      return `${klass.name} is in lesson ${klass.lesson + 1} now. Change it when the lesson is over.`
    }
    if ((klass.done.length || klass.lesson !== null) && lessons.length < before.length) return `${klass.name} has started this course: its lessons cannot be removed.`
    for (const [id, answers] of Object.entries(klass.answers)) {
      if (!Object.keys(answers).length || !was.has(id)) continue
      if (!is.has(id) || meaning(was.get(id)) !== meaning(is.get(id))) {
        const { a } = was.get(id)
        return `"${a[typesIn(a)[0]]}" already has answers from ${klass.name}. You can change its words, not its options, unit, image or lesson. To change them, make a copy of the course.`
      }
    }
  }
  return null
}

export function save({ id, title, lessons, revision }, classes) {
  const course = get(id)
  if (!course?.own) return { error: 'This course cannot be changed: make a copy.' }
  if (revision !== course.revision) return { error: 'This course was changed in another window. Reload the page to continue.' }
  if (!Array.isArray(lessons) || !lessons.length || lessons.length > MAX_LESSONS) return { error: `A course has from 1 to ${MAX_LESSONS} lessons.` }
  const clean = lessons.map((l) => cleanLesson(l ?? {}))
  const reason = conflict(course, clean, classes)
  if (reason) return { error: reason }
  const saved = write(id, text(120)(title) ?? course.title, clean, revision + 1)
  const { problems, revision: next } = forEditing(saved)
  return { problems, revision: next }
}

export function remove(id) {
  if (!get(id)?.own) return { error: 'This course cannot be deleted.' }
  rmSync(path.join(OWN, id), { recursive: true, force: true })
  all.delete(id)
  return { ok: true }
}

const KINDS = [
  ['jpg', (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['png', (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))],
  ['webp', (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP'],
]

/** Saves an image of the teacher. Its real content decides what it is, not its name. */
export function addImage(id, name, bytes) {
  const course = get(id)
  if (!course?.own) return { error: 'This course cannot be changed: make a copy.' }
  const kind = Buffer.isBuffer(bytes) && KINDS.find(([, is]) => is(bytes))
  if (!kind) return { error: 'Use a JPG, PNG or WebP image.' }
  if (course.images.size >= MAX_IMAGES) return { error: `A course can hold ${MAX_IMAGES} images at most.` }
  const base = slug(String(name).replace(IMAGE, ''), 'image')
  let file = `${base}.${kind[0]}`
  for (let n = 2; course.images.has(file); n++) file = `${base}-${n}.${kind[0]}`
  writeFileSync(path.join(course.folder, file), bytes)
  course.images.add(file)
  return { file }
}
