import { resolveApiUrl } from './runtimeConfig'

const ACCESS_TOKEN_KEY = 'ops_access_token'

export class ApiError extends Error {
  constructor ({ message, errorCode = 'API_ERROR', endpoint = '', status = 0, recoverable = true, cause } = {}) {
    super(message || '请求失败')
    this.name = 'ApiError'
    this.errorCode = errorCode
    this.endpoint = endpoint
    this.status = status
    this.recoverable = recoverable
    this.cause = cause
  }
}

export function getAccessToken () {
  if (typeof window === 'undefined') {
    return ''
  }
  return localStorage.getItem(ACCESS_TOKEN_KEY) || ''
}

export function setAccessToken (token = '') {
  if (typeof window === 'undefined') {
    return
  }
  if (token) {
    localStorage.setItem(ACCESS_TOKEN_KEY, token)
  } else {
    localStorage.removeItem(ACCESS_TOKEN_KEY)
  }
}

async function parseResponse (res, endpoint) {
  const payload = await res.json().catch(() => ({}))
  if (!res.ok || payload?.ok === false) {
    const message = payload?.error?.message || `HTTP ${res.status}`
    throw new ApiError({
      message,
      errorCode: payload?.error?.code || 'HTTP_ERROR',
      endpoint,
      status: res.status,
      recoverable: res.status >= 500 || res.status === 0,
    })
  }
  return payload
}

export async function apiRequest (path, { method = 'GET', body, headers = {}, auth = true } = {}) {
  const token = getAccessToken()
  const endpoint = resolveApiUrl(path)
  let res
  try {
    res = await fetch(endpoint, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(auth && token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      body: body == null ? undefined : JSON.stringify(body),
    })
  } catch (error) {
    throw new ApiError({
      message: '无法连接后端服务，请检查网络或后端地址。',
      errorCode: 'NETWORK_ERROR',
      endpoint,
      status: 0,
      recoverable: true,
      cause: error,
    })
  }

  return parseResponse(res, endpoint)
}

export const apiGet = (path, options = {}) => apiRequest(path, { ...options, method: 'GET' })
export const apiPost = (path, body, options = {}) => apiRequest(path, { ...options, method: 'POST', body })
export const apiPatch = (path, body, options = {}) => apiRequest(path, { ...options, method: 'PATCH', body })
