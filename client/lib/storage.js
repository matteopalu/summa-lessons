// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
// Storage can be unavailable (private windows, blocked site data): every access is guarded.

export function readStored(storage, key) {
  try {
    return window[storage].getItem(key)
  } catch {
    return null
  }
}

export function writeStored(storage, key, value) {
  try {
    if (value === null) window[storage].removeItem(key)
    else window[storage].setItem(key, value)
  } catch {
    // Not critical: the person picks the name, or writes the password, again.
  }
}

/** A random id for this browser: it finds its student again in the next lesson, without an account. */
export function deviceId() {
  let id = readStored('localStorage', 'summa:device')
  if (!id) {
    // randomUUID exists only on secure pages, and a school server may be reached at a plain http address.
    id = Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('')
    writeStored('localStorage', 'summa:device', id)
  }
  return id
}

const PASSWORD = 'summa:password'
export const readPassword = () => readStored('sessionStorage', PASSWORD)
export const writePassword = (value) => writeStored('sessionStorage', PASSWORD, value)
