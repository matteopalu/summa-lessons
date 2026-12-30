// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import Question from '../activities/Question.jsx'
import Show, { isShown } from '../activities/Show.jsx'
import { SHOW, toActivity, viewOf } from '../../shared/activities.js'
import { collectedIn } from './types.js'

const PEOPLE = 18

/** Invented answers, always the same: enough to see what a chart or an image will look like. */
function inventAnswers(questions) {
  return Object.fromEntries(
    [...questions].map(([id, q], k) => [
      id,
      Object.fromEntries(
        Array.from({ length: PEOPLE }, (_, i) => {
          const chance = Math.abs(Math.sin((i + 1) * 12.9 + (k + 1) * 78.2) * 43758.5) % 1
          const second = Math.abs(Math.sin((i + 1) * 39.3 + (k + 1) * 11.1) * 24634.6) % 1
          if (q.type === 'choice') return [i, q.options[Math.floor(chance * chance * q.options.length)]]
          if (q.type === 'number') return [i, Math.round(q.min + chance * Math.min(q.max - q.min, 40))]
          return [i, { x: 0.2 + chance * 0.6, y: 0.3 + second * 0.4, comment: q.comment ? 'What the student wrote' : '' }]
        }),
      ),
    ]),
  )
}

export default function Preview({ raw, questions, courseId, complete }) {
  const activity = toActivity(raw, courseId)
  const collected = collectedIn(questions, courseId)
  const shows = SHOW.includes(activity.type)
  // An activity still to complete cannot be drawn: its data may be missing or not fit.
  if (shows && !complete) return <p className="source">The preview appears when this activity is complete.</p>
  const answers = shows ? inventAnswers(collected) : {}
  const view = viewOf(activity, collected, answers)
  const me = { answers: Object.fromEntries(Object.entries(answers).map(([id, all]) => [id, all[0]])) }
  return (
    <div className="phone">
      <h2>{activity.title || 'Title'}</h2>
      {isShown(activity) ? (
        <Show view={view} me={me} />
      ) : activity.type === 'mark' && !activity.image ? (
        <p className="source">Add an image to see it here.</p>
      ) : (
        // Nothing is sent: it only shows how the question looks and works.
        <Question key={JSON.stringify(raw)} activity={activity} send={async () => ({})} />
      )}
      {shows ? <p className="source">These answers are invented.</p> : null}
    </div>
  )
}
