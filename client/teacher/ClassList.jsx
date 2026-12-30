// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import { useCallback, useEffect, useState } from 'react'
import { AboutLink } from '../About.jsx'

function NewClass({ courses, send, onError }) {
  const usable = courses.filter((c) => !c.errors.length)
  // Coming from a course, that one is already chosen.
  const asked = new URLSearchParams(window.location.search).get('course')
  const [form, setForm] = useState({ name: '', courseId: (usable.find((c) => c.id === asked) ?? usable[0])?.id ?? '', rosterText: '' })
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value })
  return (
    <form
      className="new-class"
      onSubmit={async (e) => {
        e.preventDefault()
        const reply = await send('create', form)
        if (reply.error) onError(reply.error)
        else window.location.assign(`/console/${reply.code}`)
      }}
    >
      <h2>New class</h2>
      <label>
        Name of the class
        <input className="field" value={form.name} onChange={set('name')} />
      </label>
      <label>
        Course
        <select className="field" value={form.courseId} onChange={set('courseId')}>
          {usable.map((c) => (
            <option key={c.id} value={c.id}>
              {c.title}, {c.lessons} lessons
            </option>
          ))}
        </select>
      </label>
      <label>
        Students, one per line. Nicknames are fine.
        <textarea className="field" rows={8} value={form.rosterText} onChange={set('rosterText')} />
      </label>
      <button type="submit" className="button button--main" disabled={!form.name.trim() || !form.rosterText.trim() || !form.courseId}>
        Create the class
      </button>
    </form>
  )
}

export default function ClassList({ status, send }) {
  const [home, setHome] = useState(null)
  const [error, setError] = useState(null)
  const refresh = useCallback(async () => {
    const reply = await send('home')
    if (reply.error) setError(reply.error)
    else setHome(reply)
  }, [send])

  useEffect(() => {
    if (status === 'ready') refresh()
  }, [status, refresh])

  if (!home) return null
  // The teacher's own courses say what is missing in the form; here only samples with mistakes in their files.
  const broken = home.courses.filter((c) => !c.own && c.errors.length)
  return (
    <main className="home">
      <nav className="tabs">
        <a href="/console" aria-current="page">
          Classes
        </a>
        <a href="/courses">Courses</a>
      </nav>
      <h1>Your classes</h1>
      {error ? <p role="alert" className="offline">{error}</p> : null}
      <div className="home-columns">
        <section>
          {home.classes.length ? null : <p>No classes yet.</p>}
          <ul className="class-list">
            {home.classes.map((c) => (
              <li key={c.code}>
                <a href={`/console/${c.code}`}>{c.name}</a>
                <span className="source">
                  {c.course} · {c.students} students · {c.held} {c.held === 1 ? 'lesson' : 'lessons'} held
                </span>
                <span className="row-tools">
                <button
                  type="button"
                  className="button button--light"
                  aria-label={`Delete ${c.name}`}
                  onClick={async () => {
                    if (!window.confirm(`Delete "${c.name}" and all its answers? This cannot be undone.`)) return
                    await send('delete', { code: c.code })
                    refresh()
                  }}
                >
                  Delete
                </button>
                </span>
              </li>
            ))}
          </ul>
          {broken.map((c) => (
            <div key={c.id} className="course-errors">
              <h3>{c.title}: to fix before it can be used</h3>
              <ul>
                {c.errors.map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
            </div>
          ))}
        </section>
        <NewClass courses={home.courses} send={send} onError={setError} />
      </div>
      <AboutLink />
    </main>
  )
}
