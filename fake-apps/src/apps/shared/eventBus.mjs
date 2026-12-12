export const eventBus = {
  _listeners: {},
  on (event, handler) {
    if (!this._listeners[event]) {
      this._listeners[event] = []
    }
    this._listeners[event].push(handler)
  },
  off (event, handler) {
    if (!this._listeners[event]) {
      return
    }
    this._listeners[event] = this._listeners[event].filter(h => h !== handler)
  },
  emit (event, payload) {
    const handlers = this._listeners[event] || []
    for (const handler of handlers) {
      try {
        handler(payload)
      } catch (error) {
        console.error('eventBus handler error', error)
      }
    }
  },
}

export default eventBus
