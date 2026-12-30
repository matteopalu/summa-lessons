// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import { useRef, useState } from 'react'
import { readPassword } from '../lib/storage.js'

// The fields of the form. Each one shows a value and says when it changes.

export function Text({ label, note, value, onChange, long, autoFocus, ...rest }) {
  const Tag = long ? 'textarea' : 'input'
  return (
    <label>
      <span className="label">{label}</span> {note ? <span className="source">{note}</span> : null}
      <Tag className="field" value={value ?? ''} rows={long ? 4 : undefined} autoFocus={autoFocus} onChange={(e) => onChange(e.target.value)} {...rest} />
    </label>
  )
}

/** A number kept as it is written, so a half-written one ("-", "1,") is not lost. */
export function NumberField({ label, note, value, onChange }) {
  const [text, setText] = useState(value ?? '')
  return (
    <Text
      label={label}
      note={note}
      inputMode="decimal"
      value={text}
      onChange={(t) => {
        setText(t)
        const n = Number(t.replace(',', '.'))
        onChange(t.trim() && Number.isFinite(n) ? n : undefined)
      }}
    />
  )
}

/** The limits of the groups of a chart: "10, 20, 30". */
export function Groups({ value, onChange }) {
  const [text, setText] = useState((value ?? []).join(', '))
  return (
    <Text
      label="Groups"
      note="“10, 20, 30” makes four: up to 10, 10 to 20, 20 to 30, over 30"
      value={text}
      onChange={(t) => {
        setText(t)
        onChange(t.split(/[,;\s]+/).filter(Boolean).map(Number).filter(Number.isFinite))
      }}
    />
  )
}

export function Options({ value, onChange }) {
  const options = value ?? []
  const set = (i, text) => onChange(options.map((o, k) => (k === i ? text : o)))
  return (
    <fieldset>
      <legend className="label">Options</legend>
      {options.map((option, i) => (
        <div key={i} className="option">
          <input className="field" aria-label={`Option ${i + 1}`} value={option} onChange={(e) => set(i, e.target.value)} />
          {options.length > 2 ? (
            <button type="button" className="button button--light" aria-label={`Remove option ${i + 1}`} onClick={() => onChange(options.filter((_, k) => k !== i))}>
              Remove
            </button>
          ) : null}
        </div>
      ))}
      {options.length < 12 ? (
        <button type="button" className="button button--light" onClick={() => onChange([...options, ''])}>
          Add an option
        </button>
      ) : null}
    </fieldset>
  )
}

export function ImageField({ courseId, activity, onChange, optional }) {
  const input = useRef(null)
  const [state, setState] = useState(null)
  const upload = async (file) => {
    if (!file) return
    setState('Adding the image…')
    try {
      const reply = await fetch(`/api/courses/${courseId}/images?name=${encodeURIComponent(file.name)}`, {
        method: 'POST',
        headers: { 'x-console-password': encodeURIComponent(readPassword() ?? ''), 'content-type': 'application/octet-stream' },
        body: file,
      })
      const { file: name, error } = await reply.json()
      setState(error ?? null)
      if (name) onChange({ image: name })
    } catch {
      setState('The image did not arrive: try again.')
    }
  }
  return (
    <>
      <div>
        <span className="label">Image</span> <span className="source">{optional ? 'optional. ' : ''}Use one you have the right to show</span>
        <div className="field image-field">
          {activity.image ? <img src={`/media/${courseId}/${encodeURIComponent(activity.image)}`} alt="" /> : null}
          <span>{activity.image ?? 'No image yet'}</span>
          {optional && activity.image ? (
            <button type="button" className="button button--light" onClick={() => onChange({ image: undefined, alt: undefined })}>
              Remove
            </button>
          ) : null}
          <button type="button" className="button" onClick={() => input.current.click()}>
            {activity.image ? 'Change' : 'Choose an image'}
          </button>
          <input
            ref={input}
            type="file"
            hidden
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              upload(e.target.files[0])
              e.target.value = ''
            }}
          />
        </div>
        <p role="status" className="source">
          {state}
        </p>
      </div>
      {activity.image ? <Text label="Description of the image" note="for those who cannot see it" value={activity.alt} onChange={(alt) => onChange({ alt })} /> : null}
    </>
  )
}
