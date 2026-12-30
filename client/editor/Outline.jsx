// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import { INFO, titleOf, typeOf } from './types.js'

/** The course at a glance: its lessons and their activities. Here they are added, moved and removed. */
export default function Outline({ lessons, open, problems, actions }) {
  const broken = (l, a) => problems.some((p) => p.lesson === l && p.activity === a)
  return (
    <nav aria-label="Lessons">
      <ol className="lessons">
        {lessons.map((lesson, l) => (
          <li key={lesson.key} className={l === open.lesson ? 'is-live' : undefined}>
            {l === open.lesson ? (
              <>
                <label className="lesson-title">
                  <span className="source">Lesson {l + 1}</span>
                  <input className="field" value={lesson.title} maxLength={120} onChange={(e) => actions.renameLesson(l, e.target.value)} />
                </label>
                <ol className="steps">
                  {lesson.activities.map((a, i) => {
                    const here = i === open.activity
                    return (
                      <li key={a.key} className="step">
                        <button type="button" aria-current={here ? 'step' : undefined} onClick={() => actions.open(l, i)}>
                          <span className={broken(l, i) ? 'source to-complete' : 'source'}>{broken(l, i) ? 'To complete' : INFO[typeOf(a)].name}</span> {titleOf(a) || 'Without a title'}
                        </button>
                        {here ? (
                          <span className="step-tools">
                            <button type="button" aria-label="Move up" title="Move up" disabled={i === 0} onClick={() => actions.move(l, i, -1)}>
                              ↑
                            </button>
                            <button type="button" aria-label="Move down" title="Move down" disabled={i === lesson.activities.length - 1} onClick={() => actions.move(l, i, 1)}>
                              ↓
                            </button>
                            <button type="button" className="step-remove" onClick={() => actions.remove(l, i)}>
                              Remove
                            </button>
                          </span>
                        ) : null}
                      </li>
                    )
                  })}
                </ol>
                <button type="button" className="button" aria-pressed={open.activity === 'new'} onClick={() => actions.open(l, 'new')}>
                  Add an activity
                </button>
                {lessons.length > 1 ? (
                  <button type="button" className="button button--light" onClick={() => actions.removeLesson(l)}>
                    Remove this lesson
                  </button>
                ) : null}
              </>
            ) : (
              <button type="button" className="lesson-open" onClick={() => actions.open(l, lesson.activities.length ? 0 : 'new')}>
                <strong>
                  {l + 1}. {lesson.title || 'Without a title'}
                </strong>
                <span className={problems.some((p) => p.lesson === l) ? 'source to-complete' : 'source'}>
                  {problems.some((p) => p.lesson === l) ? 'To complete' : `${lesson.activities.length} activities`}
                </span>
              </button>
            )}
          </li>
        ))}
      </ol>
      <button type="button" className="button button--wide" onClick={actions.addLesson}>
        Add a lesson
      </button>
    </nav>
  )
}
