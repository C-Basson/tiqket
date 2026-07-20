import { useEffect, useRef } from 'react'
import { io, Socket } from 'socket.io-client'

export function useSocket(onEvent?: (event: string, data: unknown) => void) {
  const socketRef = useRef<Socket | null>(null)
  // Keep the latest callback in a ref — the effect below only runs once (so the socket
  // isn't torn down/reconnected every render), but onAny must still call the CURRENT
  // closure, not whatever `onEvent` looked like on the very first render. Without this,
  // any state the callback reads (e.g. current route, current user) stays frozen forever.
  const onEventRef = useRef(onEvent)
  onEventRef.current = onEvent

  useEffect(() => {
    const token = localStorage.getItem('tiqket_token')
    if (!token) return

    const socket = io(window.location.origin, { auth: { token } })

    socket.on('connect', () => console.log('[Socket] Connected'))
    socket.on('disconnect', () => console.log('[Socket] Disconnected'))
    socket.onAny((event, data) => onEventRef.current?.(event, data))

    socketRef.current = socket
    return () => { socket.disconnect() }
  }, [])

  return socketRef.current
}
