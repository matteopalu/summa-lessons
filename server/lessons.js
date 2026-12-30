// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
// Reads the lesson files and checks them. A course is a folder; its lessons are the .yaml files inside,
// in alphabetical order. A mistake is reported before the lesson starts, with the file, the line and the activity.
//
// This is a first check, enough for the activities that exist. A full specification of the format does not exist yet.

import { readdirSync, readFileSync } from 'node:fs'
import path from 'node:path'
import { LineCounter, isMap, isSeq, parseDocument } from 'yaml'
import { COLLECT, SHOW, toActivity, TYPES, typesIn } from '../shared/activities.js'

const ID = /^[a-z][a-z0-9-]*$/
export const IMAGE = /\.(jpe?g|png|webp)$/i
const isText = (v) => typeof v === 'string' && v.trim() !== ''
const isLabel = (v) => isText(v) || typeof v === 'number'
const goodGroups = (g) => Array.isArray(g) && g.length > 0 && g.every((n, k) => Number.isFinite(n) && (k === 0 || n > g[k - 1]))

/** An error as one line of text. */
export const describe = ({ file, line, message }) => (file ? `${file}, line ${line}: ${message}` : message)

/** Reads one lesson file. The course gathers its errors and, in `collected`, the questions met so far. */
function parseLesson({ name: file, text }, lesson, course) {
  const lines = new LineCounter()
  const doc = parseDocument(text, { lineCounter: lines })
  // `form`: the same mistake for those who write with the form, without the words of the text file.
  const report = (line, activity, message, form) => course.errors.push({ file, line, lesson, activity, message, form })
  const at = (node) => (node?.range ? lines.linePos(node.range[0]).line : 1)
  if (doc.errors.length) {
    for (const e of doc.errors) report(e.linePos?.[0].line ?? 1, null, e.message.split('\n')[0])
    return null
  }
  const data = doc.toJS()
  if (!isText(data?.title)) report(1, null, 'The lesson has no title.')
  const list = doc.get('activities')
  const result = { file, course: data?.course, title: data?.title ?? '', raw: [], activities: [] }
  if (!isSeq(list) || !list.items.length) {
    report(1, null, 'The lesson has no activities.')
    return result
  }
  result.raw = data.activities
  result.activities = list.items.map((node, i) => checkActivity(data.activities[i], isMap(node), lesson, course, (message, form) => report(at(node), i, message, form)))
  return result
}

function checkActivity(raw, isObject, lesson, { id: courseId, collected, images }, fail) {
  if (!isObject) return fail('An activity must start with its type, for example "slide: Welcome".')
  const types = typesIn(raw)
  if (types.length !== 1) {
    return fail(`An activity needs exactly one type (${TYPES.join(', ')}), here there ${types.length ? `are ${types.length}` : 'is none'}.`)
  }
  const [type] = types
  const activity = toActivity(raw, courseId)
  const name = isText(raw[type]) ? `"${raw[type]}"` : `This activity (${type})`
  if (!isText(raw[type])) fail(`${name} has no title.`, COLLECT.includes(type) ? 'Write the question.' : 'Write the title.')

  if (type === 'mark' && !raw.image) fail(`${name} needs an image.`, 'Choose an image.')
  if (raw.image) {
    if (!images.has(raw.image)) fail(`The image "${raw.image}" is not in the folder of the course.`)
    if (!isText(raw.alt)) fail(`The image of ${name} needs "alt": a description for those who cannot see it.`, 'Describe the image, for those who cannot see it.')
  }
  if (type === 'choice') {
    const { options } = activity
    if (options.length < 2 || !raw.options.every(isLabel) || new Set(options).size !== options.length) {
      fail(`${name} needs at least two options, all different.`, 'Write at least two options, all different.')
    }
  }
  if (type === 'number' && !(Number.isFinite(activity.min) && Number.isFinite(activity.max) && activity.min < activity.max)) {
    fail(`In ${name} the lowest number must be less than the highest.`, 'The lowest number must be less than the highest.')
  }
  if (COLLECT.includes(type)) {
    if (!ID.test(raw.id ?? '')) fail(`${name} collects answers: it needs an id in small letters, for example "first-look".`)
    else if (collected.has(raw.id)) fail(`The id "${raw.id}" is already used in this course.`)
    else collected.set(raw.id, { ...activity, lesson })
  }
  if (SHOW.includes(type)) {
    if (!activity.data.length) fail(`${name} does not say which answers to show.`, 'Choose which answers to show.')
    const found = activity.data.map((id) => collected.get(id)).filter(Boolean)
    for (const id of activity.data) {
      if (!collected.has(id)) fail(`${name} uses the data "${id}", but no earlier activity collects it.`, 'It uses a question that comes later or was removed. Move this activity after the question, or choose another one.')
    }
    if (found.length && found.length === activity.data.length) checkShow(activity, name, found, fail)
  }
  return activity
}

/** What each way of showing data asks of its sources. */
function checkShow({ type, groups, with: other }, name, found, fail) {
  const [first, second] = found
  if (type === 'mine') return
  if (found.length > 2) return fail(`${name} can show two sets of data at most.`)
  if (type === 'picture') {
    if (found.some((s) => s.type !== 'mark')) fail(`${name} can only show points marked on an image.`)
    else if (second && second.image !== first.image) fail(`${name} uses points marked on two different images.`)
    return
  }
  if (found.some((s) => s.type === 'mark')) return fail(`${name} cannot show points marked on an image: use "picture".`)
  if (first.type === 'number' && !goodGroups(groups)) fail(`${name} shows numbers: it needs groups, from the lowest, for example [10, 20, 30].`, 'Write the limits of the groups, from the lowest.')
  if (type === 'bars') return second && fail(`${name} can show one set of data: to see two, use "compare".`)
  if (second) {
    if (second.type !== first.type || String(second.options) !== String(first.options)) fail(`${name} compares two questions with different answers.`)
    return
  }
  if (first.type !== 'choice' || !isText(other?.name) || !other.percent) {
    return fail(`${name} needs two sets of data, or a choice and "with" (a name and the percentages).`, other ? 'Write whose figures they are.' : 'Choose what to compare these answers with.')
  }
  for (const o of first.options) if (!Number.isFinite(other.percent[o])) fail(`${name} has no percentage for "${o}".`, `Write the percentage for "${o}".`)
}

/** `files`: [{ name, text }] in order; `images`: names of the images in the folder. */
export function buildCourse(id, files, images = []) {
  const course = { id, title: id, lessons: [], collected: new Map(), images: new Set(images), errors: [] }
  course.lessons = files.map((file, i) => parseLesson(file, i, course)).filter(Boolean)
  course.title = course.lessons[0]?.course ?? id
  if (!files.length) course.errors.push({ lesson: null, activity: null, message: `${id}: the folder has no lessons.` })
  return course
}

export function readCourse(dir, id) {
  const folder = path.join(dir, id)
  const names = readdirSync(folder).toSorted()
  const files = names.filter((f) => /\.ya?ml$/.test(f)).map((name) => ({ name, text: readFileSync(path.join(folder, name), 'utf8') }))
  return { ...buildCourse(id, files, names.filter((f) => IMAGE.test(f))), folder }
}

export function readCourses(dir) {
  return readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => readCourse(dir, d.name))
}
