// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
// What an activity shows, on the class screen or on a student's device: only the size changes (CSS).
// Every number is written as text, so a chart can be read without seeing its bars.
import Picture from './Picture.jsx'

const collectedIn = ({ total, lesson }) => `${total} ${total === 1 ? 'answer' : 'answers'}, collected in lesson ${lesson}`

/** Where the data comes from: under every chart and picture. */
function Source({ sets }) {
  if (sets.length === 1) return <p className="source">{collectedIn(sets[0])}</p>
  return <p className="source">{sets.map((s) => `${s.name}: ${s.lesson ? `${s.total} ${s.total === 1 ? 'answer' : 'answers'}` : (s.source ?? 'given by the teacher')}`).join('. ')}.</p>
}

function Slide({ activity }) {
  return (
    <>
      {activity.text ? <p className="slide-text">{activity.text}</p> : null}
      {activity.image ? <Picture image={activity.image} alt={activity.alt} /> : null}
    </>
  )
}

function Bars({ result: { rows, sets, unit } }) {
  const pairs = sets.length === 2
  const top = Math.max(1, ...rows.flatMap((r) => r.values))
  return (
    <>
      {pairs ? (
        <p className="legend" aria-hidden="true">
          <span className="key bar--first" /> {sets[0].name}
          <span className="key bar--last" /> {sets[1].name}
        </p>
      ) : null}
      <ul className={pairs ? 'bars bars--pairs' : 'bars'}>
        {rows.map((r) => (
          <li key={r.label}>
            <span className="bar-label">
              {r.label}
              {unit ? ` ${unit}` : ''}
            </span>
            <span className="bar-rows">
              {r.values.map((value, i) => (
                <span key={i} className="bar-row">
                  {pairs ? <span className="visually-hidden">{sets[i].name}: </span> : null}
                  <span className="bar-track" aria-hidden="true">
                    <span className={`bar ${pairs && i === 0 ? 'bar--first' : 'bar--last'}`} style={{ width: `${(value / top) * 100}%` }} />
                  </span>
                  <span className="bar-value">
                    {value}
                    {pairs ? '%' : ''}
                  </span>
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
      <Source sets={sets} />
    </>
  )
}

/** Two sets of points go on two images side by side: on the same one they would cover each other. */
function ClassPicture({ result: { sets, points, image, alt } }) {
  if (sets.length === 1) {
    return (
      <>
        <Source sets={sets} />
        <Picture image={image} alt={alt} points={points[0]} />
      </>
    )
  }
  return (
    <div className="picture-pair">
      {sets.map((set, i) => (
        <figure key={i}>
          <figcaption>
            <strong>{set.name}</strong> <span className="source">{set.total} answers</span>
          </figcaption>
          <Picture image={image} alt={alt} points={points[i]} />
        </figure>
      ))}
    </div>
  )
}

function OwnAnswer({ question, answer }) {
  if (answer === undefined) return 'You did not answer'
  if (question.type !== 'mark') return `${answer}${question.unit ? ` ${question.unit}` : ''}`
  return (
    <>
      {answer.comment ? <span className="own-comment">“{answer.comment}”</span> : null}
      <Picture image={question.image} alt={question.alt} points={[answer]} />
    </>
  )
}

function Mine({ view, me }) {
  if (!me) return <p className="slide-text">Look at your own screen: your answers are back.</p>
  return (
    <dl className="mine">
      {view.questions.map((q) => (
        <div key={q.id}>
          <dt>
            {q.question} <span className="source">Lesson {q.lesson}</span>
          </dt>
          <dd>
            <OwnAnswer question={q} answer={me.answers[q.id]} />
          </dd>
        </div>
      ))}
    </dl>
  )
}

const SHOW = { slide: Slide, bars: Bars, compare: Bars, mine: Mine, picture: ClassPicture }
export const isShown = (activity) => activity.type in SHOW

export default function Show({ view, me }) {
  const Body = SHOW[view.activity.type]
  return <Body activity={view.activity} result={view.result} view={view} me={me} />
}
