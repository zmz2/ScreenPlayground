import { JOB_STAGE_PATH_MAP } from '@/apps/job-simulator/components/navigation'

export function todayKey () {
  const now = new Date()
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function enterJobStage (store, stage) {
  store.ensureInitialized()
  store.ui.activeTab = stage
  if (!store.ui.selectedDate) {
    store.setSelectedDate(todayKey())
  }
}

export function stagePath (stage = 'discover') {
  return JOB_STAGE_PATH_MAP[stage] || JOB_STAGE_PATH_MAP.discover
}
