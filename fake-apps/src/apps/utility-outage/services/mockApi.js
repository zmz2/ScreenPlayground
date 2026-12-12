import { createSessionRng, randomInt } from '@/shared/utils/sessionRandom'

const sessionRng = createSessionRng()

function sleep (ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

export async function mockLatency ({ min = 180, max = 520 } = {}) {
  const ms = randomInt(min, max, sessionRng)
  await sleep(ms)
}
