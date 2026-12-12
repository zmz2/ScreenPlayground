import { resolveWsUrl } from './runtimeConfig'

export function connectChannel (channel, { onMessage, onOpen, onClose } = {}) {
  const ws = new WebSocket(resolveWsUrl(channel))
  ws.addEventListener('open', () => {
    if (typeof onOpen === 'function') {
      onOpen()
    }
  })
  ws.onmessage = event => {
    let payload = null
    try {
      payload = JSON.parse(String(event.data || '{}'))
    } catch {
      payload = { type: 'raw', body: String(event.data || '') }
    }
    if (typeof onMessage === 'function') {
      onMessage(payload)
    }
  }
  ws.addEventListener('close', () => {
    if (typeof onClose === 'function') {
      onClose()
    }
  })
  return ws
}
