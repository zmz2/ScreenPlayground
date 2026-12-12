import { useSystemSettingsStore } from '@/shared/stores/systemSettings'

export function useSystemGuard (appId = 'system') {
  const settings = useSystemSettingsStore()

  const guardMutation = (actionId = 'unknown', options = {}) =>
    settings.checkPermission(appId, actionId, options)

  const runWithSync = async (actionId = 'unknown', run, options = {}) => {
    const permission = guardMutation(actionId, options)
    if (!permission.ok) {
      return permission
    }
    return settings.runSync({
      app: appId,
      action: actionId,
      run,
      payload: options.payload || {},
    })
  }

  return {
    settings,
    guardMutation,
    runWithSync,
  }
}
