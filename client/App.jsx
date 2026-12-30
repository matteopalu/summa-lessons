// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import { lazy, Suspense } from 'react'
import About, { AboutLink } from './About.jsx'
import Message from './activities/Message.jsx'
import { NAME } from '../shared/about.js'

// Each screen is loaded only when its address is opened: students never download the console.
const StudentApp = lazy(() => import('./student/StudentApp.jsx'))
const ConsoleApp = lazy(() => import('./teacher/ConsoleApp.jsx'))
const BoardApp = lazy(() => import('./screen/BoardApp.jsx'))

function route(pathname) {
  const [, area, code] = pathname.match(/^\/(c|console|courses|board)(?:\/([\w-]+))?\/?$/) ?? []
  if (area === 'c' && code) return <StudentApp code={code} />
  if (area === 'board' && code) return <BoardApp code={code} />
  if (area === 'console') return <ConsoleApp code={code} />
  if (area === 'courses') return <ConsoleApp courses id={code} />
  if (/^\/about\/?$/.test(pathname)) return <About />
  return (
    <>
      <Message title={NAME}>
        Students: open the link of your class. Teachers: <a href="/console">open the console</a>.
      </Message>
      <AboutLink />
    </>
  )
}

export default function App() {
  return <Suspense fallback={null}>{route(window.location.pathname)}</Suspense>
}
