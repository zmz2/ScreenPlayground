export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:3800/api/v1'
export const WS_BASE_URL = import.meta.env.VITE_WS_BASE_URL || 'ws://127.0.0.1:3800/ws'
export const BACKEND_ROOT_URL = import.meta.env.VITE_BACKEND_ROOT_URL || API_BASE_URL.replace(/\/api\/v1\/?$/, '')

export function resolveApiUrl (path = '') {
  const clean = String(path || '').replace(/^\/+/, '')
  return `${API_BASE_URL}/${clean}`
}

export function resolveWsUrl (channel = '') {
  const clean = String(channel || '').replace(/^\/+/, '')
  return `${WS_BASE_URL}/${clean}`
}

export function resolveHealthUrl () {
  return `${BACKEND_ROOT_URL}/health`
}
