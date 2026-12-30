// © 2026 Matteo Palù. AGPL-3.0-or-later, with the additional term in NOTICE.
import { useCallback, useEffect, useState } from 'react'
import { io } from 'socket.io-client'

/**
 * One connection to the server. Socket.IO reconnects on its own and, if the school network blocks
 * WebSockets, uses normal requests; the server sends everything again on every connection.
 * `auth` must keep the same identity between renders. `events`: what this screen listens to.
 * Returns { status, data, send }; status: connecting | ready | offline | refused.
 */
export function useSocket(auth, events) {
  const [socket, setSocket] = useState(null)
  const [status, setStatus] = useState('connecting')
  const [data, setData] = useState({})
  const names = events.join()

  useEffect(() => {
    if (!auth) return
    setStatus('connecting')
    const s = io({ auth, reconnectionDelayMax: 4000 })
    s.on('connect', () => setStatus('ready'))
    s.on('disconnect', () => setStatus('offline'))
    // The server refused (wrong link or password), or it cannot be reached and Socket.IO keeps trying.
    s.on('connect_error', () => setStatus(s.active ? 'offline' : 'refused'))
    for (const name of names.split(',').filter(Boolean)) s.on(name, (value) => setData((d) => ({ ...d, [name]: value })))
    setSocket(s)
    return () => s.disconnect()
  }, [auth, names])

  const send = useCallback(
    async (event, payload) => {
      // Offline, a command is refused at once: sent later by itself, it could arrive at the wrong moment.
      if (!socket?.connected) return { error: 'No connection: try again in a moment.' }
      try {
        return await socket.timeout(8000).emitWithAck(event, payload)
      } catch {
        return { error: 'The server did not answer: try again.' }
      }
    },
    [socket],
  )
  return { status, data, send }
}
