import { createPinia, defineStore } from 'pinia'

export default createPinia()

function defaultState () {
  return {
    id: '',
    app: '',
    templateId: '',
    instruction: '',
    goals: [],
    params: {},
    meta: {},
    templateMeta: {},
    reward: 0,
    rewardBreakdown: [],
    startTime: 0,
    endTime: 0,
    steps: 0,
    done: false,
    terminated: false,
    truncated: false,
    eventLog: [],
    taskContext: {},
    ruleOnce: {},
    ruleApplications: {},
    completedStages: {},
    completedStageEvidence: {},
    completedPotentialStageIds: [],
    completedPotentialStageCount: 0,
    totalPotentialStageCount: 0,
    stageProgress: [],
    evaluationInitialStores: {},
  }
}

export const useRLStateStore = defineStore('rl-state', {
  state: () => defaultState(),
  actions: {
    resetState () {
      Object.assign(this, defaultState())
    },
  },
})
