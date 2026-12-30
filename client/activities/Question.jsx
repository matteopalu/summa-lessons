// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import { useState } from 'react'
import Picture from './Picture.jsx'

// The activities that collect an answer. It can be changed until the class moves on.

function ChoiceQuestion({ activity, value, onAnswer }) {
  return (
    <div className="choices" role="group" aria-label={activity.title}>
      {activity.options.map((option) => (
        <button key={option} type="button" className="choice" aria-pressed={value === option} onClick={() => onAnswer(option)}>
          <span className="choice-mark" aria-hidden="true" />
          {option}
        </button>
      ))}
    </div>
  )
}

function NumberQuestion({ activity, value, onAnswer }) {
  const [text, setText] = useState(value ?? '')
  const number = Number(String(text).replace(',', '.'))
  const valid = String(text).trim() !== '' && number >= activity.min && number <= activity.max
  return (
    <form
      className="number"
      onSubmit={(e) => {
        e.preventDefault()
        if (valid) onAnswer(number)
      }}
    >
      <label>
        <input inputMode="decimal" autoComplete="off" aria-label={activity.title} aria-describedby="number-range" value={text} onChange={(e) => setText(e.target.value)} />
        {activity.unit ? <span>{activity.unit}</span> : null}
      </label>
      <p id="number-range" className="source">
        A number from {activity.min} to {activity.max}
      </p>
      <button type="submit" className="button button--main" disabled={!valid || number === value}>
        Send
      </button>
    </form>
  )
}

const MOVES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
const inside = (n) => Math.min(1, Math.max(0, n))

/** One point on an image, with a short reason. Without a mouse, the arrow keys move the point. */
function MarkQuestion({ activity, value, onAnswer }) {
  const [point, setPoint] = useState(value ? { x: value.x, y: value.y } : null)
  const [comment, setComment] = useState(value?.comment ?? '')
  const saved = value && point.x === value.x && point.y === value.y && comment.trim() === value.comment
  return (
    <form
      className="mark"
      onSubmit={(e) => {
        e.preventDefault()
        if (point) onAnswer({ ...point, comment })
      }}
    >
      <Picture
        image={activity.image}
        alt={activity.alt}
        points={point ? [point] : []}
        role="group"
        tabIndex={0}
        aria-label="Touch the image to place your point, or move it with the arrow keys"
        onClick={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          setPoint({ x: inside((e.clientX - box.left) / box.width), y: inside((e.clientY - box.top) / box.height) })
        }}
        onKeyDown={(e) => {
          const move = MOVES[e.key]
          if (!move) return
          e.preventDefault()
          const from = point ?? { x: 0.5, y: 0.5 }
          setPoint({ x: inside(from.x + move[0] * 0.02), y: inside(from.y + move[1] * 0.02) })
        }}
      />
      {activity.comment ? (
        <label>
          {activity.comment}
          <textarea className="field" rows={2} maxLength={140} value={comment} onChange={(e) => setComment(e.target.value)} />
        </label>
      ) : null}
      <button type="submit" className="button button--main" disabled={!point || saved}>
        Send
      </button>
    </form>
  )
}

const BODY = { choice: ChoiceQuestion, number: NumberQuestion, mark: MarkQuestion }

export default function Question({ activity, value, send }) {
  const [error, setError] = useState(null)
  const answer = async (next) => setError((await send('answer', { activityId: activity.id, value: next })).error ?? null)
  const Body = BODY[activity.type]
  return (
    <>
      <Body activity={activity} value={value} onAnswer={answer} />
      <p className="status-line" role="status">
        {error ?? (value !== undefined ? 'Answer saved. You can change it until the class moves on.' : '')}
      </p>
    </>
  )
}
