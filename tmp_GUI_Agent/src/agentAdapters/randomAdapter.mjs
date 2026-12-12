import { normalizeActionEnvelope } from './protocol.mjs'

function pickEnvFirst(keys, fallback) {
  for (const k of keys) {
    const v = process.env[k]
    if (v != null && v !== '') return v
  }
  return fallback
}

function seedToUint32(value) {
  let hash = 0x811C_9DC5
  for (const char of String(value ?? '')) {
    hash ^= char.codePointAt(0)
    hash = Math.imul(hash, 0x0100_0193)
  }
  return hash >>> 0
}

function mulberry32(seed) {
  let state = seed >>> 0
  return () => {
    state += 0x6D_2B_79_F5
    let value = state
    value = Math.imul(value ^ (value >>> 15), value | 1)
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61)
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296
  }
}

function randInt(min, max, rng) {
  return Math.floor(rng() * (max - min + 1)) + min
}

function randomChoice(arr, rng) {
  return arr[Math.floor(rng() * arr.length)]
}

export class RandomAgentAdapter {
  constructor({
    maxSteps = Number(pickEnvFirst(['GUI_AGENT_RANDOM_MAX_STEPS'], 20)),
    finishProbability = Number(pickEnvFirst(['GUI_AGENT_RANDOM_FINISH_PROB'], 0.05)),
    seed = process.env.GUI_AGENT_SEED || '0',
    logger = null,
  } = {}) {
    this.maxSteps = Math.max(1, Math.round(maxSteps) || 20)
    this.finishProbability = Math.max(0, Math.min(1, finishProbability) || 0.05)
    this.kind = 'random'
    this.logger = logger
    this.seed = String(seed ?? '0')
    this.rng = mulberry32(seedToUint32(this.seed))
    this.stepCounter = 0
  }

  resetConversation() {
    this.stepCounter = 0
    this.rng = mulberry32(seedToUint32(this.seed))
  }

  async log(type, data) {
    if (this.logger && typeof this.logger === 'function') {
      await this.logger(type, data)
    }
  }

  randomAction(observation) {
    const viewport = observation?.viewport || { width: 1280, height: 720 }
    const w = viewport.width || 1280
    const h = viewport.height || 720

    const actionTypes = ['click', 'scroll', 'press', 'wait']
    const type = randomChoice(actionTypes, this.rng)

    const actions = {
      click: {
        action: {
          type: 'click',
          x: randInt(10, w - 10, this.rng),
          y: randInt(10, h - 10, this.rng),
          button: 'left',
          click_count: 1,
        },
        reasoning: `Random click at (${randInt(10, w - 10, this.rng)}, ${randInt(10, h - 10, this.rng)})`,
      },
      scroll: {
        action: {
          type: 'scroll',
          deltaX: 0,
          deltaY: randomChoice([-300, -200, 300, 200, -500, 500], this.rng),
        },
        reasoning: `Random scroll deltaY=${randomChoice([-300, -200, 300, 200, -500, 500], this.rng)}`,
      },
      press: {
        action: {
          type: 'press',
          key: randomChoice(['Enter', 'Tab', 'Escape', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'], this.rng),
        },
        reasoning: `Random press ${randomChoice(['Enter', 'Tab', 'Escape', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp'], this.rng)}`,
      },
      wait: {
        action: {
          type: 'wait',
          ms: randomChoice([500, 1000, 1500, 2000], this.rng),
        },
        reasoning: `Random wait ${randomChoice([500, 1000, 1500, 2000], this.rng)}ms`,
      },
    }

    return actions[type]
  }

  async nextAction({ observation, signal } = {}) {
    this.stepCounter++

    if (this.stepCounter >= this.maxSteps) {
      return normalizeActionEnvelope({
        action: {
          type: 'finish',
          status: 'failed',
          reason: `max_steps_reached(${this.maxSteps})`,
        },
        reasoning: `Random agent reached max steps (${this.maxSteps}), giving up.`,
      })
    }

    if (this.rng() < this.finishProbability && this.stepCounter > 2) {
      return normalizeActionEnvelope({
        action: {
          type: 'finish',
          status: 'failed',
          reason: 'random_give_up',
        },
        reasoning: `Random agent decided to give up at step ${this.stepCounter}.`,
      })
    }

    const action = this.randomAction(observation)
    return normalizeActionEnvelope({
      action: action.action,
      reasoning: action.reasoning,
    })
  }

  async repairAction(repairRound, lastError, stepNumber, observation) {
    const action = this.randomAction(observation)
    return normalizeActionEnvelope({
      action: action.action,
      reasoning: `${action.reasoning} (repair round ${repairRound})`,
    })
  }
}
