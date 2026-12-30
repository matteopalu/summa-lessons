// © 2026 Matteo Palù. GPL-3.0-or-later.
// Serves the two modules to h5p-standalone and keeps the answers in memory. It is a test, not a part of Summa.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import path from 'node:path'

const here = import.meta.dirname
const PORT = process.env.PORT ?? 4020
const answers = []
const QUESTION = { question: 'Which words matter most?', text: 'Hope is the thing with feathers that perches in the soul, and sings the tune without the words, and never stops at all.' }

const h5p = (name) => ({ title: name, mainLibrary: `H5P.${name}`, language: 'en', embedTypes: ['div'], preloadedDependencies: [{ machineName: `H5P.${name}`, majorVersion: 1, minorVersion: 0 }] })
const generated = {
  '/content/student/h5p.json': () => h5p('OpenWords'),
  '/content/student/content/content.json': () => QUESTION,
  '/content/class/h5p.json': () => h5p('ClassWords'),
  // The answers collected by the first module become the content of the second.
  '/content/class/content/content.json': () => ({ ...QUESTION, answers }),
}

const page = (folder, collect) => `<!doctype html><html lang="en"><meta charset="utf-8"><title>${folder}</title>
<div id="module"></div>
<script src="/player/main.bundle.js"></script>
<script>
new H5PStandalone.H5P(document.getElementById('module'), {
  h5pJsonPath: '/content/${folder}', librariesPath: '/modules', frameJs: '/player/frame.bundle.js', frameCss: '/player/styles/h5p.css', embedType: 'div',
}).then(() => {
  ${collect ? `H5P.externalDispatcher.on('xAPI', async (event) => {
    const { verb, result } = event.data.statement
    if (verb.id !== 'http://adlnet.gov/expapi/verbs/answered') return
    await fetch('/answers', { method: 'POST', body: JSON.stringify(result) })
    document.body.dataset.saved = 'yes'
  })` : ''}
  document.body.dataset.ready = 'yes'
})
</script></html>`

const TYPES = { '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf' }
const FOLDERS = { '/modules/': path.join(here, 'modules'), '/player/': path.join(here, 'node_modules/h5p-standalone/dist') }

const server = createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost')
  const send = (body, type = 'text/html; charset=utf-8') => res.writeHead(200, { 'content-type': type, 'cache-control': 'no-store' }).end(body)
  if (req.method === 'POST' && pathname === '/answers') {
    let body = ''
    for await (const chunk of req) body += chunk
    const { response } = JSON.parse(body)
    if (!/^\d+(\[,\]\d+)*$/.test(response)) return res.writeHead(400).end()
    answers.push(response)
    return send('ok')
  }
  if (pathname === '/') return send(page('student', true))
  if (pathname === '/class') return send(page('class', false))
  if (generated[pathname]) return send(JSON.stringify(generated[pathname]()), 'application/json')
  for (const [prefix, folder] of Object.entries(FOLDERS)) {
    if (!pathname.startsWith(prefix)) continue
    const file = path.join(folder, decodeURIComponent(pathname.slice(prefix.length)))
    if (!file.startsWith(folder + path.sep)) break
    try {
      return send(await readFile(file), TYPES[path.extname(file)] ?? 'application/octet-stream')
    } catch {
      break
    }
  }
  res.writeHead(404).end()
})
server.listen(PORT, '127.0.0.1', () => console.log(`Student: http://localhost:${PORT}   Class: http://localhost:${PORT}/class`))
