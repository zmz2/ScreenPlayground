<template>
  <section class="budget-workspace" data-testid="budget-shell">
    <header class="workspace-header">
      <div class="header-copy">
        <p class="eyebrow">{{ desk.store.scenario.monthLabel }} · {{ desk.store.scenario.householdName }}</p>
        <h1>{{ heroHeadline }}</h1>
        <p>{{ heroDetail }}</p>
      </div>
      <div class="header-actions">
        <span class="entry-badge" data-testid="budget-entry-count">{{ desk.store.filteredEntries.length }} entries</span>
        <button class="ghost-btn" :disabled="desk.store.loading" @click="desk.store.reset()">Reset to month start</button>
        <button v-if="showVersionRail" class="ghost-btn" data-testid="budget-save-version" @click="desk.saveVersion">Save monthly snapshot</button>
        <button class="ghost-btn" @click="desk.goTo('/apps/budget/insights')">Monthly Review</button>
        <button class="solid-btn" data-testid="budget-open-networth" @click="desk.goTo('/apps/budget/net-worth')">Net Worth View</button>
      </div>
    </header>

    <v-alert v-if="desk.store.error" class="mt-4" type="error" variant="tonal">{{ desk.store.error }}</v-alert>
    <v-alert v-if="desk.store.validationMessage" class="mt-4" type="warning" variant="tonal">{{ desk.store.validationMessage }}</v-alert>

    <nav aria-label="Budget page navigation" class="scene-strip">
      <button
        v-for="item in desk.sceneTabs"
        :key="item.id"
        :class="['scene-pill', { active: activeScene === item.id }]"
        @click="desk.openScene(item.id)"
      >
        <span>{{ item.label }}</span>
        <small>{{ item.note }}</small>
      </button>
    </nav>

    <section class="workspace-grid" :class="{ compact: !showContextRail && !showVersionRail }">
      <aside v-if="showContextRail" class="context-rail">
        <article v-if="desk.primaryQueueItem" class="panel quick-summary">
          <p class="kicker">Current priority</p>
          <h2>{{ desk.primaryQueueItem.title }}</h2>
          <p>{{ desk.primaryQueueItem.detail }}</p>
          <button class="mini-btn" @click="desk.goToQueueScene()">Go to corresponding page</button>
        </article>

        <article class="panel stats-panel">
          <p class="kicker">This month's overview</p>
          <div class="stat-list">
            <article v-for="item in desk.heroStats.slice(0, 3)" :key="item.label" class="stat-item">
              <span>{{ item.label }}</span>
              <strong :class="item.tone">{{ item.value }}</strong>
              <small>{{ item.note }}</small>
            </article>
          </div>
        </article>

        <article class="panel feed-panel">
          <div class="panel-head">
            <p class="kicker">Recent changes</p>
            <span>{{ desk.store.activityLog.length }} items</span>
          </div>
          <div class="feed-list">
            <article v-for="item in desk.store.activityPreview" :key="item.id" class="feed-item">
              <strong>{{ item.title }}</strong>
              <p>{{ item.detail }}</p>
              <small>{{ desk.formatTime(item.createdAt) }}</small>
            </article>
          </div>
        </article>
      </aside>

      <main class="stage-slot">
        <slot />
      </main>

      <aside v-if="showVersionRail" class="version-rail">
        <article class="panel versions-panel">
          <div class="panel-head">
            <p class="kicker">Monthly snapshot</p>
            <span>{{ desk.store.versionCount }} items</span>
          </div>
          <input v-model="desk.versionForm.label" maxlength="20" placeholder="Snapshot name">
          <textarea v-model="desk.versionForm.note" maxlength="80" placeholder="What do you want to record in this snapshot" rows="2" />
          <div class="version-list">
            <article v-for="(item, index) in desk.store.ledgerVersions" :key="item.id" class="version-item">
              <div>
                <strong>{{ item.label }}</strong>
                <p>{{ item.note }}</p>
                <small>{{ desk.formatTime(item.createdAt) }}</small>
              </div>
              <button class="mini-btn" :data-testid="`budget-restore-version-${index}`" @click="desk.store.restoreLedgerVersion(item.id)">Restore</button>
            </article>
          </div>
        </article>
      </aside>
    </section>
  </section>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    desk: {
      type: Object,
      required: true,
    },
    activeScene: {
      type: String,
      default: 'overview',
    },
    showContextRail: {
      type: Boolean,
      default: true,
    },
    showVersionRail: {
      type: Boolean,
      default: false,
    },
  })

  const currentScene = computed(() => props.desk.sceneTabs.find(item => item.id === props.activeScene))
  const heroHeadline = computed(() => {
    const stats = props.desk.heroStats || []
    const remaining = stats.find(item => item.label.includes('Remaining')) || stats[1]
    if (remaining?.value) {
      return `${remaining.label} ${remaining.value}`
    }
    return currentScene.value?.title || 'Budget Ledger'
  })
  const heroDetail = computed(() => {
    const stats = props.desk.heroStats || []
    const netFlow = stats[0]
    const queueTitle = props.desk.primaryQueueItem?.title
    const entryCount = props.desk.store.filteredEntries.length || 0
    const parts = []
    if (netFlow?.value) {
      parts.push(`${netFlow.label} ${netFlow.value}`)
    }
    if (queueTitle) {
      parts.push(`Suggested action: ${queueTitle}`)
    }
    if (entryCount) {
      parts.push(`${entryCount} entries`)
    }
    if (parts.length > 0) {
      return parts.join(' · ')
    }
    return currentScene.value?.description || props.desk.store.scenario.focusGoal
  })
</script>

<style scoped>
.budget-workspace {
  min-height: 100vh;
  padding: 24px;
  background:
    radial-gradient(circle at top left, rgba(123, 173, 255, 0.18), transparent 28%),
    radial-gradient(circle at top right, rgba(111, 208, 181, 0.2), transparent 26%),
    linear-gradient(180deg, #eef4f9 0%, #e6edf6 100%);
  color: #173126;
}

.workspace-header,
.panel,
.scene-pill {
  background: rgba(255, 255, 255, 0.92);
  border: 1px solid rgba(23, 49, 38, 0.1);
  box-shadow: 0 16px 34px rgba(18, 44, 67, 0.08);
}

.workspace-header {
  border-radius: 22px;
  padding: 18px;
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: flex-start;
}

.header-copy {
  max-width: 560px;
}

.header-copy h1 {
  margin: 0;
  font-family: Georgia, 'Times New Roman', serif;
  font-size: clamp(1.5rem, 2vw, 1.9rem);
}

.header-copy p {
  margin: 8px 0 0;
  color: #5b6f65;
}

.eyebrow,
.kicker {
  margin: 0 0 8px;
  color: #5b6f65;
  text-transform: uppercase;
  letter-spacing: 0.16em;
  font-size: 0.75rem;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.entry-badge {
  border-radius: 999px;
  padding: 6px 10px;
  background: rgba(38, 98, 177, 0.12);
  color: #1f4f8f;
  font-size: 0.82rem;
}

.ghost-btn,
.solid-btn,
.mini-btn,
.scene-pill {
  border: none;
  font: inherit;
  cursor: pointer;
  transition: transform 0.18s ease, box-shadow 0.18s ease, background 0.18s ease;
}

.ghost-btn,
.mini-btn {
  border-radius: 12px;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.94);
  border: 1px solid rgba(23, 49, 38, 0.14);
  color: #173126;
}

.solid-btn {
  border-radius: 12px;
  padding: 10px 14px;
  background: linear-gradient(135deg, #2b6dac 0%, #2b8c75 100%);
  color: #fff;
  box-shadow: 0 10px 18px rgba(43, 109, 172, 0.25);
}

.ghost-btn:hover,
.solid-btn:hover,
.mini-btn:hover,
.scene-pill:hover {
  transform: translateY(-1px);
}

.ghost-btn:disabled,
.solid-btn:disabled,
.mini-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  transform: none;
}

.scene-strip {
  margin: 16px 0;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.scene-pill {
  text-align: left;
  border-radius: 16px;
  padding: 12px;
}

.scene-pill span {
  display: block;
  font-weight: 700;
}

.scene-pill small {
  color: #5b6f65;
}

.scene-pill.active {
  background: linear-gradient(135deg, rgba(43, 109, 172, 0.18), rgba(43, 140, 117, 0.18));
  border-color: rgba(43, 109, 172, 0.4);
}

.workspace-grid {
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr) 300px;
  gap: 14px;
  align-items: start;
}

.workspace-grid.compact {
  grid-template-columns: minmax(0, 1fr);
}

.context-rail,
.version-rail,
.stage-slot {
  display: grid;
  gap: 12px;
}

.panel {
  border-radius: 18px;
  padding: 14px;
}

.quick-summary h2 {
  margin: 0;
  font-size: 1.05rem;
}

.quick-summary p {
  color: #5b6f65;
}

.stat-list,
.feed-list,
.version-list {
  display: grid;
  gap: 10px;
}

.stat-item,
.feed-item,
.version-item {
  border-radius: 12px;
  border: 1px solid rgba(23, 49, 38, 0.12);
  padding: 10px;
  background: rgba(255, 255, 255, 0.85);
}

.stat-item strong {
  display: block;
  margin-top: 4px;
}

.feed-item p,
.version-item p,
.feed-item small,
.version-item small {
  margin: 2px 0 0;
  color: #5b6f65;
  font-size: 0.8rem;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  margin-bottom: 10px;
}

.version-item {
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

.version-rail textarea,
.version-rail input {
  width: 100%;
  border-radius: 12px;
  padding: 10px;
  border: 1px solid rgba(23, 49, 38, 0.12);
  background: rgba(255, 255, 255, 0.95);
  color: inherit;
  font: inherit;
}

.tone-good {
  color: #1d6a53;
}

.tone-bad {
  color: #a3422f;
}

@media (max-width: 1120px) {
  .workspace-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .scene-strip {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
