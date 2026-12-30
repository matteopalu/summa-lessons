// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
// Technical log only. RULE: never pass names or answers here, only event names and technical details.

export function log(event, details = {}) {
  const parts = Object.entries(details).map(([k, v]) => `${k}=${v}`)
  console.log(`[${new Date().toISOString()}] ${event}${parts.length ? ' ' + parts.join(' ') : ''}`)
}
