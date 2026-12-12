export const ROLLBACK_IGNORED_STORE_IDS = ['system-settings', 'rl-state']

export const ROLLBACK_IGNORED_STORAGE_KEYS = [
  'ops_access_token',
  'vuetify:dynamic-reload',
]

export const ROLLBACK_IGNORED_STORAGE_PREFIXES = ['rollback:']

export function shouldIgnoreRollbackStoreId (storeId = '') {
  return ROLLBACK_IGNORED_STORE_IDS.includes(String(storeId || ''))
}

export function shouldIgnoreRollbackStorageKey (key = '') {
  const value = String(key || '')
  if (!value) {
    return false
  }
  if (ROLLBACK_IGNORED_STORAGE_KEYS.includes(value)) {
    return true
  }
  return ROLLBACK_IGNORED_STORAGE_PREFIXES.some(prefix => value.startsWith(prefix))
}

export function filterRollbackPiniaState (state = {}) {
  return Object.fromEntries(
    Object.entries(state || {}).filter(([key]) => !shouldIgnoreRollbackStoreId(key)),
  )
}

export function filterRollbackLocalStorageState (state = {}) {
  return Object.fromEntries(
    Object.entries(state || {}).filter(([key]) => !shouldIgnoreRollbackStorageKey(key)),
  )
}
