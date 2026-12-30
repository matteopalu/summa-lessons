// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import { useCallback, useEffect, useState } from 'react'
import { AboutLink } from '../About.jsx'

function Course({ course, children }) {
  return (
    <li>
      {course.own ? <a href={`/courses/${course.id}`}>{course.title}</a> : <strong>{course.title}</strong>}
      <span className="source">
        {course.lessons} {course.lessons === 1 ? 'lesson' : 'lessons'}
        {course.own && course.errors.length ? ' · to complete' : ''}
      </span>
      <span className="row-tools">{children}</span>
    </li>
  )
}

/** The teacher's courses, the way to write a new one, and the samples to start from. */
export default function CourseList({ status, send }) {
  const [courses, setCourses] = useState(null)
  const [title, setTitle] = useState('')
  const [error, setError] = useState(null)
  const refresh = useCallback(() => send('home').then((r) => (r.error ? setError(r.error) : setCourses(r.courses))), [send])
  useEffect(() => {
    if (status === 'ready') refresh()
  }, [status, refresh])

  const go = async (event, data) => {
    const reply = await send(event, data)
    if (reply.error) setError(reply.error)
    else window.location.assign(`/courses/${reply.id}`)
  }
  if (!courses) return null
  const own = courses.filter((c) => c.own)
  return (
    <main className="home">
      <nav className="tabs">
        <a href="/console">Classes</a>
        <a href="/courses" aria-current="page">
          Courses
        </a>
      </nav>
      <h1>Your courses</h1>
      {error ? (
        <p role="alert" className="offline">
          {error}
        </p>
      ) : null}
      <div className="home-columns">
        <section>
          {own.length ? null : <p>No courses yet. Write a new one, or start from a sample.</p>}
          <ul className="class-list">
            {own.map((c) => (
              <Course key={c.id} course={c}>
                <button type="button" className="button button--light" aria-label={`Make a copy of ${c.title}`} onClick={() => go('copy-course', { id: c.id })}>
                  Make a copy
                </button>
                <button
                  type="button"
                  className="button button--light"
                  aria-label={`Delete ${c.title}`}
                  onClick={async () => {
                    if (!window.confirm(`Delete the course "${c.title}"? This cannot be undone.`)) return
                    setError((await send('delete-course', { id: c.id })).error ?? null)
                    refresh()
                  }}
                >
                  Delete
                </button>
              </Course>
            ))}
          </ul>
          <h2 className="samples">Start from a sample</h2>
          <ul className="class-list">
            {courses
              .filter((c) => !c.own)
              .map((c) => (
                <Course key={c.id} course={c}>
                  <button type="button" className="button" aria-label={`Make a copy of ${c.title}`} onClick={() => go('copy-course', { id: c.id })}>
                    Make a copy
                  </button>
                </Course>
              ))}
          </ul>
        </section>
        <form
          className="new-class"
          onSubmit={(e) => {
            e.preventDefault()
            go('new-course', { title })
          }}
        >
          <h2>New course</h2>
          <label>
            Title
            <input className="field" value={title} maxLength={120} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <button type="submit" className="button button--main" disabled={!title.trim()}>
            Write the first lesson
          </button>
        </form>
      </div>
      <AboutLink />
    </main>
  )
}
