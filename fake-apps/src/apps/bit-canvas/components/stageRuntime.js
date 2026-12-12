import { createSessionRng, pickByRng, randomInt, shuffleByRng } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()

export async function ensureBitCanvasReady (store) {
  await store.hydrate()
  if (!store.activeFrame && store.frames.length > 0) {
    store.setActiveFrame(0)
  }
}

export function formatStamp (value) {
  const date = new Date(Number(value || Date.now()))
  return date.toLocaleString('zh-CN', { hour12: false })
}

export function randomSuffix () {
  return randomInt(100, 999, sessionRng)
}
