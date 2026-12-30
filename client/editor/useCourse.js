// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import { useEffect, useRef, useState } from 'react'
import { newActivity, newLesson, questionsBefore, withKeys, withoutKeys } from './types.js'

/**
 * The course being written. Every change is saved by itself a moment after the last key.
 * `state`: saved | saving | refused | offline. Refused: the server said why, and nothing was changed on its side.
 */
export function useCourse(id, status, send) {
  const [course, setCourse] = useState(null)
  const [open, setOpen] = useState({ lesson: 0, activity: 0 })
  const [state, setState] = useState('saved')
  const [error, setError] = useState(null)
  const [version, setVersion] = useState(0) // grows at every change of the teacher
  const revision = useRef(0)
  const saving = useRef(false)
  const latest = useRef(null)
  latest.current = { course, version }

  useEffect(() => {
    if (status !== 'ready' || course) return
    send('course', { id }).then((reply) => {
      if (reply.error) return setError(reply.error)
      revision.current = reply.course.revision
      const lessons = withKeys(reply.course.lessons)
      setCourse({ ...reply.course, lessons })
      setOpen({ lesson: 0, activity: lessons[0]?.activities.length ? 0 : 'new' })
    })
  }, [status, id, send, course])

  useEffect(() => {
    if (!version || status !== 'ready') return
    const save = async () => {
      // One save at a time: the next one needs the revision given back by this one.
      if (saving.current) return
      saving.current = true
      const sent = latest.current
      const reply = await send('save-course', { id, title: sent.course.title, revision: revision.current, lessons: withoutKeys(sent.course.lessons) })
      saving.current = false
      if (reply.error) {
        setError(reply.error)
        setState('refused')
      } else {
        revision.current = reply.revision
        setError(null)
        setCourse((c) => ({ ...c, problems: reply.problems }))
        // Something was written in the meantime: it is saved in turn.
        if (latest.current.version !== sent.version) return save()
        setState('saved')
      }
    }
    const timer = setTimeout(save, 500)
    return () => clearTimeout(timer)
  }, [version, status, id, send])

  // Closing the page with something not saved yet asks for a confirmation.
  useEffect(() => {
    if (state === 'saved') return
    const warn = (e) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [state])

  const change = (update) => {
    setCourse((c) => ({ ...c, ...update(c) }))
    setState('saving')
    setVersion((v) => v + 1)
  }
  const changeLesson = (l, update) => change((c) => ({ lessons: c.lessons.map((x, i) => (i === l ? { ...x, ...update(x) } : x)) }))

  const actions = {
    open: (lesson, activity) => setOpen({ lesson, activity }),
    rename: (title) => change(() => ({ title })),
    renameLesson: (l, title) => changeLesson(l, () => ({ title })),
    addLesson: () => {
      change((c) => ({ lessons: [...c.lessons, newLesson(c.lessons.length + 1)] }))
      setOpen({ lesson: course.lessons.length, activity: 'new' })
    },
    removeLesson: (l) => {
      if (!window.confirm(`Remove "${course.lessons[l].title}" and its activities?`)) return
      change((c) => ({ lessons: c.lessons.filter((_, i) => i !== l) }))
      const next = Math.max(0, l - 1)
      setOpen({ lesson: next, activity: course.lessons[next === l ? l + 1 : next].activities.length ? 0 : 'new' })
    },
    add: (type) => {
      const l = open.lesson
      const at = course.lessons[l].activities.length
      const activity = newActivity(type, course.lessons, questionsBefore(course.lessons, l, at))
      changeLesson(l, (x) => ({ activities: [...x.activities, activity] }))
      setOpen({ lesson: l, activity: at })
    },
    edit: (l, i, fields) => changeLesson(l, (x) => ({ activities: x.activities.map((a, k) => (k === i ? { ...a, ...fields } : a)) })),
    move: (l, i, by) => {
      changeLesson(l, (x) => {
        const activities = [...x.activities]
        ;[activities[i], activities[i + by]] = [activities[i + by], activities[i]]
        return { activities }
      })
      setOpen({ lesson: l, activity: i + by })
    },
    remove: (l, i) => {
      changeLesson(l, (x) => ({ activities: x.activities.filter((_, k) => k !== i) }))
      setOpen({ lesson: l, activity: course.lessons[l].activities.length > 1 ? Math.max(0, i - 1) : 'new' })
    },
  }
  return { course, open, state: status === 'ready' ? state : 'offline', error, actions }
}
