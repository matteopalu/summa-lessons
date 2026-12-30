// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
// npm run check: checks every lesson without starting the server.
import { env } from '../server/config.js'
import { describe, readCourses } from '../server/lessons.js'

let failed = false
for (const { id, lessons, errors } of readCourses(process.argv[2] ?? env.coursesDir)) {
  if (errors.length) {
    failed = true
    console.error(`${id}: ${errors.length} to fix`)
    for (const e of errors) console.error(`  ${describe(e)}`)
  } else console.log(`${id}: ${lessons.length} lessons, no errors`)
}
process.exit(failed ? 1 : 0)
