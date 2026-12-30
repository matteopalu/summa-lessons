// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
// A class follows one course. Its answers are kept by activity id, not by lesson:
// that is why any later lesson can use them.

import { randomBytes } from 'node:crypto'
import { COLLECT, viewOf } from '../shared/activities.js'

const MAX_STUDENTS = 40

export function newClass({ name, courseId, rosterText }) {
  const names = [...new Set(rosterText.split('\n').map((n) => n.trim().slice(0, 40)).filter(Boolean))].slice(0, MAX_STUDENTS)
  const slug = name.normalize('NFD').toLowerCase().replace(/[^a-z0-9]+/g, '').slice(0, 20) || 'class'
  return {
    code: `${slug}-${randomBytes(2).toString('hex')}`,
    name: name.trim().slice(0, 60),
    courseId,
    createdAt: new Date().toISOString(),
    students: names.map((n, i) => ({ id: `s${i + 1}`, name: n })),
    claims: {}, // student id → the browser that uses that name
    answers: {}, // activity id → { student id → value }
    done: [], // lessons already held
    lesson: null, // index of the lesson in progress, null between lessons
    step: 0,
  }
}

export function currentActivity(klass, course) {
  // The files may have changed since the last lesson: a step that no longer exists counts as none.
  return klass.lesson === null ? null : (course.lessons[klass.lesson]?.activities[klass.step] ?? null)
}

/** What everybody can see: the current activity and, for a chart, its totals. */
export function publicView(klass, course) {
  const base = { className: klass.name, course: course.title, lesson: null, students: klass.students.length }
  const activity = currentActivity(klass, course)
  if (!activity) return { ...base, held: klass.done.length }
  const { activities, title } = course.lessons[klass.lesson]
  const view = {
    ...base,
    lesson: { number: klass.lesson + 1, title },
    step: klass.step,
    steps: activities.length,
    ...viewOf(activity, course.collected, klass.answers),
  }
  if (COLLECT.includes(activity.type)) view.answered = Object.keys(klass.answers[activity.id] ?? {}).length
  return view
}

/** The written clues next to the points, without names: for the teacher's screen only, who decides what to read aloud. */
export function clues(klass, activity) {
  const ids = activity?.type === 'mark' ? [activity.id] : activity?.type === 'picture' ? activity.data : []
  return ids
    .flatMap((id) => Object.values(klass.answers[id] ?? {}))
    .map((a) => a.comment)
    .filter(Boolean)
    .toSorted()
}

/** One student's own answers, and nobody else's. */
export function ownAnswers(klass, studentId) {
  const own = {}
  for (const [id, answers] of Object.entries(klass.answers)) if (studentId in answers) own[id] = answers[studentId]
  return own
}

const between = (n, min, max) => typeof n === 'number' && Number.isFinite(n) && n >= min && n <= max

/** The answer to keep, or undefined if it is not valid. A point is a fraction of the image, so it fits any screen. */
const READ = {
  choice: ({ options }, value) => (options.includes(value) ? value : undefined),
  number: ({ min, max }, value) => (between(value, min, max) ? value : undefined),
  mark: (_, value) =>
    between(value?.x, 0, 1) && between(value?.y, 0, 1)
      ? { x: value.x, y: value.y, comment: typeof value.comment === 'string' ? value.comment.trim().slice(0, 140) : '' }
      : undefined,
}

export function answer(klass, course, studentId, { activityId, value }) {
  const activity = currentActivity(klass, course)
  if (!activity || !COLLECT.includes(activity.type) || activity.id !== activityId) return { error: 'The class has moved on.' }
  const clean = READ[activity.type](activity, value)
  if (clean === undefined) return { error: 'This answer is not valid.' }
  klass.answers[activityId] ??= {}
  klass.answers[activityId][studentId] = clean
  return { ok: true }
}

/** The teacher's commands. */
export function command(klass, course, type, payload = {}) {
  const lesson = klass.lesson === null ? null : course.lessons[klass.lesson]
  if (type === 'start' && !lesson && course.lessons[payload?.lesson]) {
    klass.lesson = payload.lesson
    klass.step = 0
    return { ok: true }
  }
  if (type === 'go' && lesson?.activities[payload?.step]) {
    klass.step = payload.step
    return { ok: true }
  }
  if (type === 'end' && lesson) {
    if (!klass.done.includes(klass.lesson)) klass.done.push(klass.lesson)
    klass.lesson = null
    return { ok: true }
  }
  if (type === 'release' && klass.claims[payload?.studentId]) {
    delete klass.claims[payload.studentId]
    return { ok: true }
  }
  return { error: 'This command is not available now.' }
}
