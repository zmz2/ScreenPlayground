import { createSessionRng, randomInt } from '@/shared/utils/sessionRandom'
import { codeSeeds } from './seeds'
import { codeTasks } from './tasks'

const sessionRng = createSessionRng()

// Bind task instructions with starter code; seedId of null means starting from scratch
export const codeTaskPairs = [
  { referenceId: 'task-python-cli', seedId: 'seed-python-cli' },
  { referenceId: 'task-python-data', seedId: 'seed-python-cli' },
  { referenceId: 'task-go-worker', seedId: 'seed-go-worker' },
  { referenceId: 'task-go-http', seedId: 'seed-go-worker' },
  { referenceId: 'task-java-service', seedId: 'seed-java-service' },
  { referenceId: 'task-java-util', seedId: 'seed-java-service' },
  { referenceId: 'task-c-algo', seedId: 'seed-c-algo' },
  { referenceId: 'task-c-io', seedId: 'seed-c-algo' },
  { referenceId: 'task-empty-python', seedId: null },
  { referenceId: 'task-empty-go', seedId: null },
  { referenceId: 'task-empty-java', seedId: null },
  { referenceId: 'task-empty-c', seedId: null },
]

export function pickPair () {
  const idx = randomInt(0, codeTaskPairs.length - 1, sessionRng)
  const pair = codeTaskPairs[idx]
  const task = codeTasks.find(item => item.id === pair.referenceId)
  const seed = pair.seedId ? codeSeeds.find(item => item.id === pair.seedId) : null
  return { task, seed }
}
