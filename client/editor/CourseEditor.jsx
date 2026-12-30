// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import Message from '../activities/Message.jsx'
import ActivityForm from './ActivityForm.jsx'
import Outline from './Outline.jsx'
import Preview from './Preview.jsx'
import { canAdd, GROUPS, questionsBefore, typeOf } from './types.js'
import { TOGETHER } from '../../shared/activities.js'
import { useCourse } from './useCourse.js'

const STATES = { saved: 'Saved', saving: 'Saving…', refused: 'Not saved', offline: 'No connection: your changes are saved when it comes back' }

function ChooseType({ questions, onChoose }) {
  return (
    <section className="choose-type">
      <h2>What happens now in the lesson?</h2>
      {GROUPS.map((group) => (
        <div key={group.name}>
          <h3>{group.name}</h3>
          <div className="type-cards">
            {group.types.map(({ type, name, what }) => {
              const ready = canAdd(type, questions)
              return (
                <button key={type} type="button" className="type-card" disabled={!ready} onClick={() => onChoose(type)}>
                  <strong>{name}</strong>
                  <span>{ready ? what : type === 'picture' ? 'First ask for a point on an image.' : 'First ask a question.'}</span>
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </section>
  )
}

export default function CourseEditor({ id, status, send }) {
  const { course, open, state, error, actions } = useCourse(id, status, send)
  if (!course) return <Message title={error ?? 'Opening the course…'} />
  if (!course.own) return <Message title="This is a sample course">Go back to <a href="/courses">your courses</a> and make a copy to change it.</Message>

  const { lessons, problems } = course
  const choosing = open.activity === 'new'
  const activity = choosing ? null : lessons[open.lesson]?.activities[open.activity]
  const questions = questionsBefore(lessons, open.lesson, choosing ? Infinity : open.activity)
  const here = problems.filter((p) => p.lesson === open.lesson && p.activity === open.activity)
  const missing = new Set(problems.map((p) => `${p.lesson}-${p.activity}`)).size
  return (
    <main className="editor">
      <header>
        <a href="/courses">Courses</a>
        <input className="course-title" aria-label="Title of the course" value={course.title} maxLength={120} onChange={(e) => actions.rename(e.target.value)} />
        <p className="source" role="status">
          {STATES[state]}
        </p>
        {missing || state !== 'saved' ? (
          <span className="button button--off">{missing ? `${missing} to complete` : 'Use it with a class'}</span>
        ) : (
          <a className="button" href={`/console?course=${course.id}`}>
            Use it with a class
          </a>
        )}
      </header>
      {error ? (
        <p className="offline" role="alert">
          {error}{' '}
          <button type="button" className="button" onClick={() => window.location.reload()}>
            Go back to the saved version
          </button>
        </p>
      ) : null}
      <Outline lessons={lessons} open={open} problems={problems} actions={actions} />
      {activity ? (
        <>
          <div className="form-side">
            <ActivityForm key={activity.key} activity={activity} questions={questions} courseId={course.id} onChange={(fields) => actions.edit(open.lesson, open.activity, fields)} />
            {here.length ? (
              <ul className="problems" aria-label="To complete">
                {here.map((p) => (
                  <li key={p.message}>{p.message}</li>
                ))}
              </ul>
            ) : null}
          </div>
          <aside aria-label="Preview">
            <p className="source">{TOGETHER.includes(typeOf(activity)) ? 'On the class screen' : 'On the student’s device'}</p>
            <Preview raw={activity} questions={questions} courseId={course.id} complete={!here.length && state === 'saved'} />
          </aside>
        </>
      ) : (
        <ChooseType questions={questions} onChoose={actions.add} />
      )}
    </main>
  )
}
