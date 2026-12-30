// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import { useState } from 'react'
import Message from '../activities/Message.jsx'
import Picture from '../activities/Picture.jsx'
import Show, { isShown } from '../activities/Show.jsx'
import { readPassword } from '../lib/storage.js'
import { useSocket } from '../lib/useSocket.js'

const EVENTS = ['view']

/** What the class sees together: also used, smaller, inside the console. */
export function Board({ view, link }) {
  const { lesson, activity } = view
  if (!activity) {
    return (
      <div className="board">
        <p className="where">{view.course}</p>
        <h2>{view.held ? 'See you next lesson' : 'Open this link'}</h2>
        <p className="board-link">{link}</p>
      </div>
    )
  }
  return (
    <div className={activity.image || (view.result?.image && view.result.sets.length === 1) ? 'board board--picture' : 'board'}>
      <p className="where">
        {lesson.title === `Lesson ${lesson.number}` ? lesson.title : `Lesson ${lesson.number}, ${lesson.title}`}
      </p>
      <h2>{activity.title}</h2>
      {isShown(activity) ? (
        <Show view={view} />
      ) : (
        <>
          <p className="count">
            <strong>{view.answered}</strong> of {view.students} answered
          </p>
          {/* Without points: seeing them would suggest an answer to those still looking. */}
          {activity.image ? <Picture image={activity.image} alt={activity.alt} /> : null}
        </>
      )}
    </div>
  )
}

export default function BoardApp({ code }) {
  // Opened from the console, this window receives its password: no need to write it again.
  const [auth] = useState(() => ({ role: 'board', code, password: readPassword() }))
  const { status, data } = useSocket(auth, EVENTS)
  if (status === 'refused') return <Message title="Open this screen from the console" />
  if (!data.view) return <Message title="Connecting…" />
  return (
    <main className="board-screen">
      <Board view={data.view} link={`${window.location.origin}/c/${code}`} />
    </main>
  )
}
