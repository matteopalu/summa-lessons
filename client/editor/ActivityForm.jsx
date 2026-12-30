// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import { Groups, ImageField, NumberField, Options, Text } from './fields.jsx'
import { INFO, typeOf, usable } from './types.js'

const label = (q) => `${q.title} (lesson ${q.lesson + 1})`

function Source({ label: name, note, questions, value, onChange, children }) {
  return (
    <label>
      <span className="label">{name}</span> {note ? <span className="source">{note}</span> : null}
      <select className="field" value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
        {children}
        {questions.map((q) => (
          <option key={q.id} value={q.id}>
            {label(q)}
          </option>
        ))}
      </select>
    </label>
  )
}

/** Figures from outside the class, written by the teacher next to each option. */
function OtherFigures({ options, value, onChange }) {
  const set = (change) => onChange({ ...value, ...change })
  return (
    <>
      <Text label="Whose figures are they?" value={value.name} onChange={(name) => set({ name })} />
      <Text label="Where do they come from?" note="shown under the chart" value={value.source} onChange={(source) => set({ source })} />
      {options.map((o) => (
        <NumberField key={o} label={`${o}, %`} value={value.percent?.[o]} onChange={(n) => set({ percent: { ...value.percent, [o]: n } })} />
      ))}
    </>
  )
}

function Showing({ type, activity, questions, onChange }) {
  const fit = usable(type, questions)
  const ids = [activity.data].flat().filter(Boolean)
  const first = fit.find((q) => q.id === ids[0])
  const groups = first?.type === 'number' ? <Groups value={activity.groups} onChange={(g) => onChange({ groups: g })} /> : null
  const setFirst = (id) => {
    const next = fit.find((q) => q.id === id)
    // The second set may not fit the new first one: it is chosen again.
    onChange({ data: [id], with: undefined, groups: next?.type === 'number' ? (activity.groups ?? [10, 20, 30]) : undefined })
  }
  const missing = first ? null : <option value="">Choose a question</option>

  if (type === 'mine') {
    return (
      <fieldset>
        <legend className="label">Which answers does each student see again?</legend>
        {fit.map((q) => (
          <label key={q.id} className="check">
            <input type="checkbox" checked={ids.includes(q.id)} onChange={(e) => onChange({ data: fit.map((f) => f.id).filter((id) => (id === q.id ? e.target.checked : ids.includes(id))) })} />
            {label(q)}
          </label>
        ))}
      </fieldset>
    )
  }
  if (type === 'bars') {
    return (
      <>
        <Source label="Which answers do you want to show?" questions={fit} value={ids[0]} onChange={setFirst}>
          {missing}
        </Source>
        {groups}
      </>
    )
  }
  // Two moments can be compared only if they ask for the same thing: same image, or same options.
  const same = (q) => q.id !== first?.id && q.type === first?.type && q.raw.image === first?.raw.image && String(q.raw.options) === String(first?.raw.options)
  const seconds = fit.filter(same)
  const outside = type === 'compare' && first?.type === 'choice'
  return (
    <>
      <Source label={type === 'compare' ? 'First answers' : 'Which points do you want to show?'} questions={fit} value={ids[0]} onChange={setFirst}>
        {missing}
      </Source>
      <Source
        label={type === 'compare' ? 'Compare them with' : 'Next to these'}
        note={type === 'picture' ? 'optional, to see a before and an after' : seconds.length ? null : 'to compare two moments, ask the same question again in another activity'}
        questions={seconds}
        value={activity.with ? 'with' : ids[1]}
        onChange={(id) => (id === 'with' ? onChange({ data: [ids[0]], with: { name: '', percent: {} } }) : onChange({ data: id ? [ids[0], id] : [ids[0]], with: undefined }))}
      >
        <option value="">{type === 'picture' ? 'Nothing' : 'Choose'}</option>
        {outside ? <option value="with">Figures I write myself</option> : null}
      </Source>
      {groups}
      {activity.with && first ? <OtherFigures options={first.raw.options ?? []} value={activity.with} onChange={(w) => onChange({ with: w })} /> : null}
    </>
  )
}

/** The form of one activity: only the fields its type needs. */
export default function ActivityForm({ activity, questions, courseId, onChange }) {
  const type = typeOf(activity)
  const asks = ['choice', 'number', 'mark'].includes(type)
  return (
    <form className="activity-form" onSubmit={(e) => e.preventDefault()}>
      <div>
        <h2>{INFO[type].name}</h2>
        <p className="source">{INFO[type].what}</p>
      </div>
      <Text label={asks ? 'Question' : 'Title'} value={activity[type]} autoFocus={!activity[type]} maxLength={200} onChange={(v) => onChange({ [type]: v })} />
      {type === 'slide' ? <Text label="Text" long maxLength={1200} value={activity.text} onChange={(text) => onChange({ text })} /> : null}
      {type === 'slide' || type === 'mark' ? <ImageField courseId={courseId} activity={activity} optional={type === 'slide'} onChange={onChange} /> : null}
      {type === 'mark' ? <Text label="What should they write next to the point?" note="optional" maxLength={200} value={activity.comment} onChange={(comment) => onChange({ comment })} /> : null}
      {type === 'choice' ? <Options value={activity.options} onChange={(options) => onChange({ options })} /> : null}
      {type === 'number' ? (
        <div className="three">
          <Text label="Unit" note="optional" maxLength={20} value={activity.unit} onChange={(unit) => onChange({ unit })} />
          <NumberField label="Lowest" value={activity.min} onChange={(min) => onChange({ min })} />
          <NumberField label="Highest" value={activity.max} onChange={(max) => onChange({ max })} />
        </div>
      ) : null}
      {asks || type === 'slide' ? null : <Showing type={type} activity={activity} questions={questions} onChange={onChange} />}
      {asks ? <p className="source">These answers can be shown in any later activity or lesson.</p> : null}
    </form>
  )
}
