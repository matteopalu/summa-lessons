// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import { useEffect, useState } from 'react'
import Message from '../activities/Message.jsx'
import Question from '../activities/Question.jsx'
import Show from '../activities/Show.jsx'
import { deviceId, readStored, writeStored } from '../lib/storage.js'
import { useSocket } from '../lib/useSocket.js'
import { TOGETHER } from '../../shared/activities.js'

const EVENTS = ['view', 'me', 'roster']
const SHOW_HERE = 'summa:show-here'

/**
 * What the class looks at together stays on the class screen: here students find only what they do and their own answers.
 * Those who cannot see that screen well, or are in a room without one, can have everything on their device.
 */
function Together({ view, me }) {
  const [here, setHere] = useState(() => readStored('sessionStorage', SHOW_HERE) === 'yes')
  const choose = (value) => {
    setHere(value)
    writeStored('sessionStorage', SHOW_HERE, value ? 'yes' : null)
  }
  return (
    <>
      <h1>{here ? view.activity.title : 'Look at the class screen'}</h1>
      {here ? <Show view={view} me={me} /> : <p className="slide-text">{view.activity.title}</p>}
      <button type="button" className="button button--light show-here" onClick={() => choose(!here)}>
        {here ? 'Use the class screen' : 'I cannot see it: show it here'}
      </button>
    </>
  )
}

function ChooseName({ view, roster, send }) {
  const [error, setError] = useState(null)
  return (
    <main className="student">
      <p className="where">{view.course}</p>
      <h1>Who are you?</h1>
      <div className="names">
        {roster.map((s) => (
          <button key={s.id} type="button" className="choice" disabled={s.taken} onClick={async () => setError((await send('claim', { studentId: s.id })).error ?? null)}>
            {s.name}
          </button>
        ))}
      </div>
      <p className="status-line" role="status">
        {error ?? 'If your name is already taken, tell your teacher.'}
      </p>
    </main>
  )
}

export default function StudentApp({ code }) {
  const [auth] = useState(() => ({ role: 'student', code, device: deviceId() }))
  const { status, data, send } = useSocket(auth, EVENTS)
  const { view, me, roster } = data
  // Each activity starts from its top, even if the student had scrolled down in the one before.
  useEffect(() => window.scrollTo(0, 0), [view?.lesson?.number, view?.step])

  if (status === 'refused') return <Message title="This link does not work">Check the address with your teacher.</Message>
  if (!view || me === undefined) return <Message title="Connecting…" />

  const offline = status === 'offline' ? <p className="offline" role="alert">Connection lost. Trying again, your answers are safe.</p> : null
  if (!me) return <>{offline}{roster ? <ChooseName view={view} roster={roster} send={send} /> : null}</>

  const { lesson, activity } = view
  return (
    <>
      {offline}
      <main className="student">
        <p className="where">
          {me.name} · {lesson ? `Lesson ${lesson.number}, ${lesson.title}` : view.course}
        </p>
        {activity ? (
          // The key starts each activity afresh: a number half written does not move on to the next question.
          <section key={`${lesson.number}-${view.step}`} className="activity">
            {TOGETHER.includes(activity.type) ? (
              <Together view={view} me={me} />
            ) : (
              <>
                <h1>{activity.title}</h1>
                {activity.type === 'mine' ? <Show view={view} me={me} /> : <Question activity={activity} value={me.answers[activity.id]} send={send} />}
              </>
            )}
          </section>
        ) : (
          <section className="activity">
            <h1>{view.held ? 'See you next lesson' : 'The lesson is about to start'}</h1>
            <p className="slide-text">{view.held ? 'Your answers stay with your class. You will find them again here, at this same link.' : 'Wait for your teacher.'}</p>
          </section>
        )}
      </main>
    </>
  )
}
