// © 2026 Matteo Palù. GPL-3.0-or-later.
// Six simulated students answer in a real browser, then the second module shows the class. Needs Chrome: set CHROME if it is elsewhere.
import { spawn } from 'node:child_process'
import assert from 'node:assert/strict'
import puppeteer from 'puppeteer-core'

const PORT = 4021
const CHOICES = [[5, 10], [5], [15, 17], [5], [10, 20], [20]]
const EXPECTED = { 5: 3, 10: 2, 15: 1, 17: 1, 20: 2 }
const server = spawn(process.execPath, ['server.js'], { cwd: import.meta.dirname, env: { ...process.env, PORT }, stdio: ['ignore', 'pipe', 'inherit'] })
await new Promise((resolve) => server.stdout.once('data', resolve))
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome' })
try {
  const page = await browser.newPage()
  await page.setViewport({ width: 1000, height: 420, deviceScaleFactor: 2 })
  for (const words of CHOICES) {
    await page.goto(`http://localhost:${PORT}/`)
    await page.waitForSelector('body[data-ready] .open-words')
    for (const i of words) await page.click(`.word[data-index="${i}"]`)
    if (process.argv.includes('--pictures') && words === CHOICES[0]) await page.screenshot({ path: 'student.png' })
    await page.click('.send')
    await page.waitForSelector('body[data-saved]')
  }
  await page.goto(`http://localhost:${PORT}/class`)
  await page.waitForSelector('body[data-ready] .class-words')
  const shown = await page.$$eval('.class-words .words span', (all) => Object.fromEntries(all.map((s, i) => [i, Number(s.dataset.count ?? 0)]).filter(([, n]) => n)))
  assert.deepEqual(shown, Object.fromEntries(Object.entries(EXPECTED)))
  assert.equal(await page.$eval('.total', (p) => p.textContent), '6 answers')
  if (process.argv.includes('--pictures')) await page.screenshot({ path: 'class.png' })
  console.log('ok: six answers left the first module and came back in the second', shown)
} finally {
  await browser.close()
  server.kill()
}
