// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import { useEffect, useState } from 'react'
import Message from '../activities/Message.jsx'
import { Board } from '../screen/BoardApp.jsx'

const KIND = { slide: 'Slide', choice: 'Choice', number: 'Number', mark: 'Point on an image', bars: 'Chart', compare: 'Comparison', mine: 'Own answers', picture: 'Image of the class' }

function Lessons({ state, run }) {
  const { view, lessons } = state
  return (
    <ol className="lessons">
      {lessons.map((lesson, i) => {
        const live = view.lesson?.number === i + 1
        return (
          <li key={i} className={live ? 'is-live' : undefined}>
            <h2>
              {i + 1}. {lesson.title}
            </h2>
            {live ? (
              <ol className="steps">
                {lesson.activities.map((a, step) => (
                  <li key={step}>
                    <button type="button" aria-current={step === view.step ? 'step' : undefined} onClick={() => run('go', { step })}>
                      <span className="source">{KIND[a.type]}</span> {a.title}
                    </button>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="source">{lesson.held ? 'Held' : 'Not held yet'}</p>
            )}
            {view.lesson ? null : (
              <button type="button" className="button" onClick={() => run('start', { lesson: i })}>
                {lesson.held ? 'Open again' : `Start lesson ${i + 1}`}
              </button>
            )}
          </li>
        )
      })}
    </ol>
  )
}

function Students({ students, asking, run }) {
  return (
    <ul className="students">
      {students.map((s) => (
        <li key={s.id} className={asking && s.answered ? 'has-answered' : undefined}>
          <span>{s.name}</span>
          <span className="source">{asking && s.answered ? 'Answered' : s.online ? 'Here' : 'Not connected'}</span>
          {s.taken && !s.online ? (
            <button type="button" className="button button--light" aria-label={`Free the name ${s.name}`} title="Lets another device use this name" onClick={() => run('release', { studentId: s.id })}>
              Free
            </button>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

/** What the students wrote, without names. Only here: the teacher decides what to read aloud. */
function Clues({ texts }) {
  return (
    <details className="clues">
      <summary>
        {texts.length} {texts.length === 1 ? 'comment' : 'comments'}, without names, seen only here
      </summary>
      <ul>
        {texts.map((t, i) => (
          <li key={i}>{t}</li>
        ))}
      </ul>
    </details>
  )
}

export default function LiveClass({ code, status, pushed, send }) {
  const [first, setFirst] = useState(null)
  const [error, setError] = useState(null)

  // After every reconnection the console asks to follow the class again.
  useEffect(() => {
    if (status !== 'ready') return
    send('watch', { code }).then((reply) => (reply.error ? setError(reply.error) : setFirst(reply)))
  }, [status, code, send])

  const state = pushed ?? first
  if (!state) return <Message title={error ?? 'Connecting…'} />

  const run = async (type, payload) => setError((await send('command', { code, type, payload })).error ?? null)
  const { view, students } = state
  const link = `${window.location.origin}/c/${code}`
  const asking = view.answered !== undefined
  const last = view.step === view.steps - 1
  return (
    <main className="console">
      <header>
        <a href="/console">Classes</a>
        <h1>{view.className}</h1>
        <p className="source">{link}</p>
        {/* No "noopener": the new window needs this one's session to receive the password. */}
        <button type="button" className="button" onClick={() => window.open(`/board/${code}`, `board-${code}`)}>
          Open the class screen
        </button>
      </header>
      {error || status !== 'ready' ? <p className="offline" role="alert">{error ?? 'Connection lost. Trying again.'}</p> : null}
      <Lessons state={state} run={run} />
      <section className="now" aria-label="On the class screen">
        <div className="preview">
          <Board view={view} link={link} />
        </div>
        {view.activity ? (
          <div className="commands">
            <button type="button" className="button" disabled={view.step === 0} onClick={() => run('go', { step: view.step - 1 })}>
              Back
            </button>
            <button type="button" className="button button--main" onClick={() => (last ? run('end') : run('go', { step: view.step + 1 }))}>
              {last ? 'End the lesson' : 'Next'}
            </button>
          </div>
        ) : null}
        {state.clues.length ? <Clues texts={state.clues} /> : null}
        <Students students={students} asking={asking} run={run} />
      </section>
    </main>
  )
}
