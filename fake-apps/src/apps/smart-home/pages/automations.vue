<template>
  <main class="automation-page" data-testid="smart-home-automation-root">
    <section class="page-header">
      <div>
        <p class="eyebrow">Home Automation</p>
        <h1>Organize Your Common Actions</h1>
        <p>{{ store.automations.length }} automations saved, {{ store.automationLogs.length }} execution records recently.</p>
      </div>
      <div class="header-actions">
        <button class="ghost-btn" type="button" @click="router.push('/apps/smart-home')">Back to Home</button>
        <button class="ghost-btn" type="button" @click="router.push('/apps/smart-home/alerts')">Alert Management</button>
        <button class="ghost-btn" type="button" @click="router.push('/apps/smart-home/history')">Activity Feed</button>
      </div>
    </section>

    <section class="layout-grid">
      <article class="card template-card">
        <div class="section-head">
          <div>
            <p class="eyebrow">Common Scenes</p>
            <h2>Apply an Automation Directly</h2>
          </div>
          <button class="ghost-btn" type="button" @click="store.detectSceneConflict()">Detect Conflicts</button>
        </div>
        <div class="template-list">
          <button
            v-for="tpl in store.templates"
            :key="tpl.id"
            class="template-item"
            :class="{ active: store.selectedTemplateId === tpl.id }"
            :data-testid="`smart-template-${tpl.id}`"
            type="button"
            @click="applyTemplate(tpl.id)"
          >
            <strong>{{ tpl.name }}</strong>
            <span>{{ tpl.trigger }}</span>
            <small>{{ tpl.summary }}</small>
          </button>
        </div>
      </article>

      <article class="card builder-card">
        <AutomationBuilder
          :action-options="actionOptions"
          :condition-options="conditionOptions"
          :trigger-options="triggerOptions"
          @save="saveAutomation"
        />

        <section class="dryrun-card">
          <div class="section-head">
            <div>
              <p class="eyebrow">Preview Impact</p>
              <h2>Which Devices Will This Automation Affect</h2>
            </div>
          </div>
          <div class="dryrun-grid">
            <label>
              <span>Trigger</span>
              <select v-model="dryRunTrigger">
                <option v-for="item in triggerOptions" :key="item" :value="item">{{ item }}</option>
              </select>
            </label>
            <label>
              <span>Additional Condition</span>
              <select v-model="dryRunCondition">
                <option value="">None</option>
                <option v-for="item in conditionOptions" :key="item" :value="item">{{ item }}</option>
              </select>
            </label>
            <label>
              <span>Action</span>
              <select v-model="dryRunAction">
                <option v-for="item in actionOptions" :key="item" :value="item">{{ item }}</option>
              </select>
            </label>
          </div>
          <button
            class="primary-btn"
            data-testid="smart-dry-run-automation"
            :disabled="!dryRunTrigger || !dryRunAction"
            type="button"
            @click="runDryRun"
          >
            Preview Result
          </button>
          <p v-if="dryRunInfo" class="inline-note">Expected to affect {{ dryRunInfo.impacted }} devices.</p>
        </section>
      </article>

      <article class="card list-card">
        <AutomationList :items="store.automations" @toggle="store.toggleAutomation" @view-log="showLogs" />
      </article>

      <article class="card schedule-card">
        <div class="section-head">
          <div>
            <p class="eyebrow">Scheduled</p>
            <h2>Auto-execute at Fixed Time</h2>
          </div>
        </div>
        <div class="schedule-grid">
          <label>
            <span>Trigger Time</span>
            <input v-model="scheduleTrigger" placeholder="e.g. 22:30" type="text">
          </label>
          <label>
            <span>Action</span>
            <select v-model="scheduleAction">
              <option v-for="item in actionOptions" :key="item" :value="item">{{ item }}</option>
            </select>
          </label>
        </div>
        <div class="action-row">
          <button class="primary-btn" :disabled="!canSaveSchedule" type="button" @click="saveScheduleAction">Save Schedule</button>
          <button class="ghost-btn" :disabled="store.automations.length === 0" type="button" @click="setTopAutomationPriority(1)">Set First as Priority 1</button>
        </div>
        <div class="log-grid">
          <article v-for="item in store.schedules" :key="item.id" class="mini-log">
            <strong>{{ item.trigger }}</strong>
            <span>{{ item.action }}</span>
          </article>
        </div>
      </article>

      <article class="card logs-card">
        <div class="section-head">
          <div>
            <p class="eyebrow">Recent Executions</p>
            <h2>What the Automations Just Did</h2>
          </div>
          <button class="ghost-btn" type="button" @click="store.viewAutomationLog()">Refresh</button>
        </div>
        <article v-if="store.automationLogs.length === 0" class="mini-log">No execution records yet.</article>
        <article v-for="item in store.automationLogs.slice(0, 8)" :key="item.id" class="mini-log">
          <strong>{{ item.type }} · {{ item.trigger }}</strong>
          <span>Affected {{ item.impacted || 0 }} devices · {{ item.result }}</span>
          <small>{{ item.at }}</small>
        </article>
      </article>
    </section>
  </main>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import AutomationBuilder from '@/apps/smart-home/components/AutomationBuilder.vue'
  import AutomationList from '@/apps/smart-home/components/AutomationList.vue'
  import { useSmartHomeStore } from '@/apps/smart-home/stores/smartHome'

  const router = useRouter()
  const store = useSmartHomeStore()

  const triggerOptions = ['18:30 someone arrives home', '23:00 quiet hours', 'Kitchen sensor anomaly', '10 min after leaving home', 'Door lock opened']
  const conditionOptions = ['Someone is home', 'Night mode', 'Windows and doors closed', 'Common areas only']
  const actionOptions = ['Living room lights 60%', 'Turn off high-power outlet', 'Bedroom temperature 24°', 'Hallway night light 15%', 'Activate security chain']

  const scheduleTrigger = ref('')
  const scheduleAction = ref(actionOptions[0])
  const dryRunTrigger = ref(triggerOptions[0])
  const dryRunCondition = ref(conditionOptions[0])
  const dryRunAction = ref(actionOptions[0])
  const dryRunInfo = ref(null)
  const canSaveSchedule = computed(() => !!scheduleTrigger.value.trim() && !!scheduleAction.value)

  async function applyTemplate (templateId) {
    await store.applyAutomationTemplate(templateId)
  }

  async function saveAutomation (payload) {
    await store.saveAutomation(payload)
  }

  function runDryRun () {
    dryRunInfo.value = store.dryRunAutomation({
      trigger: dryRunTrigger.value,
      conditions: dryRunCondition.value ? [dryRunCondition.value] : [],
      actions: [dryRunAction.value],
    })
  }

  async function saveScheduleAction () {
    if (!canSaveSchedule.value) return
    await store.saveSchedule({
      trigger: scheduleTrigger.value.trim(),
      action: scheduleAction.value,
    })
    scheduleTrigger.value = ''
  }

  function setTopAutomationPriority (priority) {
    const id = store.automations[0]?.id
    if (!id) return
    store.setAutomationPriority(id, priority)
  }

  function showLogs () {
    store.viewAutomationLog()
  }

  onMounted(async () => {
    if (!store.sessionActive || store.rooms.length === 0) await store.startSession()
    store.setCurrentPane('automations')
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/smart-home')) {
      store.endSession()
    }
  })
</script>

<style scoped>
.automation-page {
  min-height: 100vh;
  padding: 24px;
  background: linear-gradient(180deg, #f7f4ee 0%, #eef2f8 100%);
  display: grid;
  gap: 14px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
}

.eyebrow {
  margin: 0;
  font-size: 0.72rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(78, 70, 113, 0.66);
}

h1,
h2 {
  margin: 6px 0 0;
}

p {
  margin: 8px 0 0;
  color: rgba(49, 44, 70, 0.74);
}

.header-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.layout-grid {
  display: grid;
  grid-template-columns: 0.95fr 1.05fr;
  gap: 12px;
}

.card {
  border-radius: 18px;
  border: 1px solid rgba(73, 67, 109, 0.14);
  background: rgba(255, 255, 255, 0.95);
  box-shadow: 0 14px 32px rgba(46, 39, 73, 0.08);
  padding: 14px;
}

.template-card,
.builder-card {
  display: grid;
  gap: 12px;
}

.list-card,
.schedule-card,
.logs-card {
  grid-column: span 2;
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 8px;
}

.template-list {
  display: grid;
  gap: 8px;
}

.template-item {
  border: 1px solid rgba(122, 86, 48, 0.16);
  background: rgba(250, 247, 241, 0.92);
  border-radius: 14px;
  padding: 10px;
  display: grid;
  gap: 4px;
  text-align: left;
  cursor: pointer;
}

.template-item.active {
  border-color: rgba(122, 86, 48, 0.56);
  background: rgba(122, 86, 48, 0.14);
}

.dryrun-card {
  border-radius: 14px;
  border: 1px solid rgba(89, 77, 126, 0.14);
  background: rgba(244, 241, 250, 0.82);
  padding: 12px;
}

.dryrun-grid,
.schedule-grid,
.action-row,
.header-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

label {
  display: grid;
  gap: 6px;
  flex: 1;
  min-width: 160px;
}

label span {
  color: rgba(54, 47, 79, 0.74);
  font-size: 0.86rem;
}

input,
select {
  width: 100%;
  border-radius: 12px;
  border: 1px solid rgba(80, 76, 120, 0.2);
  background: rgba(255, 255, 255, 0.96);
  padding: 10px 12px;
  font: inherit;
}

.primary-btn,
.ghost-btn {
  border: 0;
  border-radius: 999px;
  padding: 10px 14px;
  font: inherit;
  cursor: pointer;
}

.primary-btn {
  background: #7a5630;
  color: #fff;
}

.ghost-btn {
  background: rgba(75, 69, 115, 0.1);
  color: #4b4573;
}

.inline-note {
  margin-top: 8px;
  color: rgba(47, 41, 72, 0.78);
}

.log-grid {
  margin-top: 10px;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
  gap: 8px;
}

.mini-log {
  border-radius: 12px;
  border: 1px solid rgba(67, 77, 130, 0.14);
  background: rgba(246, 247, 252, 0.92);
  padding: 10px;
  display: grid;
  gap: 4px;
}

.mini-log span,
.mini-log small {
  color: rgba(45, 50, 76, 0.74);
}

@media (max-width: 980px) {
  .layout-grid {
    grid-template-columns: 1fr;
  }

  .list-card,
  .schedule-card,
  .logs-card {
    grid-column: span 1;
  }
}

@media (max-width: 640px) {
  .automation-page {
    padding: 16px;
  }
}
</style>
