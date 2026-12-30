// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import { COLLECT, SHOW, toActivity, typesIn } from '../../shared/activities.js'

/** The activities a teacher can choose from, in the order of a lesson: explain, ask, show. */
export const GROUPS = [
  { name: 'Explain', types: [{ type: 'slide', name: 'Slide', what: 'A title, a few words, an image.' }] },
  {
    name: 'Ask',
    types: [
      { type: 'choice', name: 'Choice', what: 'Everyone picks one of the options.' },
      { type: 'number', name: 'Number', what: 'A measure, a count, an estimate.' },
      { type: 'mark', name: 'Point on an image', what: 'Everyone touches a point and says why. For paintings, maps, photographs, diagrams.' },
    ],
  },
  {
    name: 'Show the answers',
    types: [
      { type: 'bars', name: 'Chart', what: 'The answers to a choice or a number.' },
      { type: 'picture', name: 'Image of the class', what: 'All the points on the image, or two moments side by side.' },
      { type: 'compare', name: 'Comparison', what: 'Two moments, or the class and other figures.' },
      { type: 'mine', name: 'Own answers', what: 'Each student finds what they answered before.' },
    ],
  },
]

export const INFO = Object.fromEntries(GROUPS.flatMap((g) => g.types).map((t) => [t.type, t]))
export const typeOf = (raw) => typesIn(raw)[0]
export const titleOf = (raw) => raw[typeOf(raw)]

/** Which kinds of answers each way of showing can use. */
const USES = { bars: ['choice', 'number'], compare: ['choice', 'number'], picture: ['mark'], mine: COLLECT }

/** The questions asked before a certain activity, in this lesson or in an earlier one. */
export function questionsBefore(lessons, lesson, activity) {
  return lessons.flatMap(({ activities }, l) =>
    l > lesson
      ? []
      : activities.flatMap((raw, a) => (COLLECT.includes(typeOf(raw)) && (l < lesson || a < activity) ? [{ id: raw.id, raw, lesson: l, type: typeOf(raw), title: titleOf(raw) || 'Question without a title' }] : [])),
  )
}

export const usable = (type, questions) => questions.filter((q) => USES[type].includes(q.type))
export const canAdd = (type, questions) => !SHOW.includes(type) || usable(type, questions).length > 0

let last = 0
/** Each lesson and activity on screen has a key of its own, so moving one never mixes up what is being written. */
export const withKeys = (lessons) => lessons.map((l) => ({ ...l, key: ++last, activities: l.activities.map((a) => ({ ...a, key: ++last })) }))
export const withoutKeys = (lessons) => lessons.map(({ key, activities, ...l }) => ({ ...l, activities: activities.map(({ key: _, ...a }) => a) }))
export const newLesson = (n) => ({ key: ++last, title: `Lesson ${n}`, activities: [] })

/** A new activity, with something already chosen when there is only one sensible choice. */
export function newActivity(type, lessons, questions) {
  const activity = { key: ++last, [type]: '' }
  if (COLLECT.includes(type)) {
    const taken = new Set(lessons.flatMap((l) => l.activities.map((a) => a.id)))
    let n = 1
    while (taken.has(`${type}-${n}`)) n++
    activity.id = `${type}-${n}`
  }
  if (type === 'choice') activity.options = ['', '']
  if (SHOW.includes(type)) {
    const latest = usable(type, questions).at(-1)
    activity.data = [latest.id]
    if (latest.type === 'number') activity.groups = [10, 20, 30]
  }
  return activity
}

/** All the questions of the course as the screens need them: activity id → activity with its lesson. */
export const collectedIn = (questions, courseId) => new Map(questions.map(({ id, raw, lesson }) => [id, { ...toActivity(raw, courseId), lesson }]))
