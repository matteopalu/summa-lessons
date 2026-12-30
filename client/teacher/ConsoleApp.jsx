// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import { lazy, useMemo, useState } from 'react'
import { readPassword, writePassword } from '../lib/storage.js'
import { useSocket } from '../lib/useSocket.js'
import ClassList from './ClassList.jsx'
import LiveClass from './LiveClass.jsx'

// The form that writes lessons is not needed during a lesson.
const CourseList = lazy(() => import('../editor/CourseList.jsx'))
const CourseEditor = lazy(() => import('../editor/CourseEditor.jsx'))

const EVENTS = ['state']

function Login({ wrong, onLogin }) {
  const [text, setText] = useState('')
  return (
    <main className="message">
      <h1>Teacher’s console</h1>
      <form
        className="login"
        onSubmit={(e) => {
          e.preventDefault()
          onLogin(text)
        }}
      >
        <label>
          Password
          <input type="password" className="field" value={text} autoFocus onChange={(e) => setText(e.target.value)} />
        </label>
        <button type="submit" className="button button--main" disabled={!text}>
          Enter
        </button>
      </form>
      <p role="status">{wrong ? 'The password is not right.' : ''}</p>
    </main>
  )
}

/** Everything behind the teacher's password: the classes (`code`: one of them) and the courses (`id`: one of them). */
export default function ConsoleApp({ code, courses, id }) {
  const [password, setPassword] = useState(readPassword)
  const auth = useMemo(() => (password ? { role: 'console', password } : null), [password])
  const { status, data, send } = useSocket(auth, EVENTS)

  if (!password || status === 'refused') {
    return (
      <Login
        wrong={status === 'refused'}
        onLogin={(value) => {
          writePassword(value)
          setPassword(value)
        }}
      />
    )
  }
  if (courses) return id ? <CourseEditor id={id} status={status} send={send} /> : <CourseList status={status} send={send} />
  if (code) return <LiveClass code={code} status={status} pushed={data.state} send={send} />
  return <ClassList status={status} send={send} />
}
