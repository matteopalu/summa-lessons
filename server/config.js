// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import { fileURLToPath } from 'node:url'
import path from 'node:path'

export const ROOT_DIR = fileURLToPath(new URL('../', import.meta.url))
const production = process.env.NODE_ENV === 'production'

export const env = {
  port: Number(process.env.PORT || 4001),
  // A default password avoids blocking the first run in development; in production it is mandatory.
  consolePassword: process.env.CONSOLE_PASSWORD || (production ? '' : 'summa'),
  dataDir: process.env.DATA_DIR || path.join(ROOT_DIR, 'data'),
  coursesDir: process.env.COURSES_DIR || path.join(ROOT_DIR, 'courses'),
}
