// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
// The types of activity and how one is written in a lesson file: its type and title first, then its details.
//   { mark: 'Which one is Matthew?', id: 'first-look', image: … }
// Used by the server, by the form that writes lessons and by its preview.

import { resultOf } from './results.js'

export const GUIDE = ['slide']
export const COLLECT = ['choice', 'number', 'mark']
export const SHOW = ['bars', 'compare', 'mine', 'picture']
export const TYPES = [...GUIDE, ...COLLECT, ...SHOW]

export const typesIn = (raw) => TYPES.filter((t) => t in raw)

/** From what is written in the file to what the screens use. */
export function toActivity(raw, courseId) {
  const [type] = typesIn(raw)
  const { [type]: title, ...rest } = raw
  const activity = { ...rest, type, title: title ?? '' }
  if (raw.image) activity.image = `/media/${courseId}/${encodeURIComponent(raw.image)}`
  if (type === 'choice') activity.options = Array.isArray(raw.options) ? raw.options.map(String) : []
  if (type === 'number') Object.assign(activity, { min: raw.min ?? 0, max: raw.max ?? 1000 })
  if (SHOW.includes(type)) activity.data = [raw.data].flat().filter((id) => id !== undefined && id !== null && id !== '')
  return activity
}

/** What the class looks at together, on the class screen. The rest happens on each student's device. */
export const TOGETHER = ['slide', 'bars', 'compare', 'picture']

/** An activity with everything a screen needs to show it. `collected`: activity id → activity with its lesson. */
export function viewOf(activity, collected, answers) {
  const view = { activity, result: resultOf(activity, collected, answers) }
  if (activity.type === 'mine') {
    // Only the questions: each screen adds the answers of its own student.
    view.questions = activity.data.map((id) => {
      const { type, title: question, unit, image, alt, lesson } = collected.get(id)
      return { id, type, question, unit, image, alt, lesson: lesson + 1 }
    })
  }
  return view
}
