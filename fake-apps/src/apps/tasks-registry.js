const benchmarkTaskModules = import.meta.glob('./benchmark-tasks/*.json', {
  eager: true,
  import: 'default',
})

function mapEstimatedSteps (numSteps) {
  const n = Number(numSteps)
  if (Number.isNaN(n) || n <= 0) {
    return 'mid'
  }
  if (n <= 5) {
    return 'short'
  }
  if (n <= 14) {
    return 'mid'
  }
  return 'long'
}

function buildRenderDescriptionSource (instruction) {
  const escaped = String(instruction || '').replace(/`/g, '\'')
  return `() => \`${escaped}\``
}

function convertRewardRules (rewardSpec) {
  if (!rewardSpec || !Array.isArray(rewardSpec.progressRewards)) {
    return []
  }
  return rewardSpec.progressRewards.map((pr, index) => {
    const eventName = pr.eventName
      || (pr.successCriteria && Array.isArray(pr.successCriteria) ? pr.successCriteria[0] : null)
      || `task_progress_${index + 1}`
    const delta = Number(pr.reward ?? pr.value ?? pr.points ?? 1)
    return {
      id: pr.id || `reward_rule_${index + 1}`,
      trigger: 'event',
      event_name: String(eventName),
      once: pr.once ?? pr.oneShot ?? pr.triggerOnce ?? true,
      computeSource: `() => ${delta}`,
    }
  })
}

function deriveStages (rewardSpec) {
  if (!rewardSpec || !Array.isArray(rewardSpec.progressRewards)) {
    return []
  }
  return rewardSpec.progressRewards.map((pr, index) => ({
    id: pr.id || `stage_${index + 1}`,
    label: pr.label || pr.name || `stage ${index + 1}`,
    successSignals: Array.isArray(pr.successCriteria)
      ? pr.successCriteria
      : (pr.eventName
          ? [pr.eventName]
          : []),
    reward: Number(pr.reward ?? pr.value ?? pr.points ?? 1),
  }))
}

function deriveFeasibleFlow (instruction) {
  if (!instruction || typeof instruction !== 'string') {
    return []
  }
  const sentences = instruction
    .split(/[。.!！\n]+/)
    .map(s => s.trim())
    .filter(Boolean)
  return sentences.length > 0 ? sentences : [instruction.trim()]
}

function convertTaskToTemplate (config) {
  const rewardRules = convertRewardRules(config.rewardSpec)
  const stages = deriveStages(config.rewardSpec)
  const feasibleFlow = deriveFeasibleFlow(config.instruction)
  const successSignals = Array.isArray(config.successCriteria)
    ? config.successCriteria
    : []

  return {
    id: config.id,
    app: config.appId,
    goal: config.goal || '',
    difficulty: String(config.difficulty || 'medium').toLowerCase(),
    estimatedSteps: mapEstimatedSteps(config.estimatedSteps),
    stages,
    feasibleFlow,
    generateParamsSource: '() => ({})',
    renderDescriptionSource: buildRenderDescriptionSource(config.instruction),
    rewardRules,
    successSignals,
    judge: config.validationHooks || null,
  }
}

function getAllRawTasks () {
  const allTasks = []
  for (const [, module] of Object.entries(benchmarkTaskModules)) {
    const config = module
    if (!config || !config.tasks || !Array.isArray(config.tasks)) {
      continue
    }
    for (const task of config.tasks) {
      allTasks.push(task)
    }
  }
  return allTasks
}

export function getAllAppTasks () {
  const grouped = {}
  const allTasks = getAllRawTasks()
  for (const task of allTasks) {
    const appId = task.appId || 'unknown'
    if (!grouped[appId]) {
      grouped[appId] = []
    }
    grouped[appId].push(task)
  }
  return grouped
}

export function registerAllTasks (controller) {
  if (!controller || typeof controller.registerTemplates !== 'function') {
    console.warn('registerAllTasks: invalid controller provided')
    return
  }

  const groupedTasks = getAllAppTasks()

  for (const [appId, tasks] of Object.entries(groupedTasks)) {
    const templates = tasks.map(task => convertTaskToTemplate(task))
    controller.registerTemplates(appId, templates)
  }
}

export default { registerAllTasks, getAllAppTasks }
