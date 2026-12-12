<template>
  <section class="gr-root" data-testid="grant-review-shell">
    <v-layout class="gr-layout">
      <v-app-bar class="gr-appbar" flat height="86">
        <div class="gr-appbar-inner">
          <v-btn
            v-if="!display.mdAndUp"
            class="gr-menu-btn"
            icon="mdi-menu"
            variant="text"
            @click="drawer = !drawer"
          />

          <div class="gr-brand">
            <p class="gr-eyebrow">grant-review · Project Review Workspace</p>
            <h1 class="gr-h1">Blind Review & Panel Review Process Control</h1>
            <p class="gr-subtitle">{{ store.orgName }} · {{ store.officeName }}</p>
          </div>

          <div class="gr-meta">
            <div class="gr-batch">
              <p class="gr-mini-label">Batch</p>
              <v-select
                class="gr-select"
                density="compact"
                hide-details
                :items="batchOptions"
                :model-value="store.selectedBatchId"
                variant="outlined"
                @update:model-value="store.setBatch"
              />
            </div>
            <div class="gr-chips">
              <v-chip class="gr-chip" label size="small" variant="tonal">
                Last Refresh
                <strong class="gr-chip-strong">{{ store.refreshedAt }}</strong>
              </v-chip>
              <span class="gr-audit-note">{{ store.auditLine }}</span>
            </div>
          </div>

          <div class="gr-actions">
            <v-btn class="gr-btn gr-btn-primary" variant="flat" @click="router.push(store.currentStagePath)">
              Continue Current Stage
            </v-btn>
          </div>
        </div>
      </v-app-bar>

      <v-navigation-drawer
        v-model="drawer"
        class="gr-drawer"
        :permanent="display.mdAndUp"
        :temporary="!display.mdAndUp"
        width="368"
      >
        <div class="gr-drawer-body">
          <v-card class="gr-card" variant="outlined">
            <v-card-title class="gr-card-title">
              {{ selectedBatch?.label || 'No Batch Selected' }}
              <v-spacer />
              <GrantReviewStatusChip :value="selectedBatch?.stage || ''" />
            </v-card-title>
            <v-card-text class="gr-card-text">
              <p class="gr-batch-window">{{ selectedBatch?.window || '-' }}</p>
              <p class="gr-batch-committee">Committee: {{ selectedBatch?.committee || '-' }}</p>
            </v-card-text>
          </v-card>

          <v-card class="gr-card mt-4" variant="outlined">
            <v-card-title class="gr-card-title">Main Path</v-card-title>
            <v-card-text class="gr-card-text">
              <v-list class="gr-nav" density="compact" nav>
                <v-list-item
                  v-for="item in navItems"
                  :key="item.id"
                  :active="isActive(item.path)"
                  rounded="lg"
                  @click="router.push(item.path)"
                >
                  <v-list-item-title class="gr-nav-title">{{ item.label }}</v-list-item-title>
                  <v-list-item-subtitle class="gr-nav-subtitle">{{ item.note }}</v-list-item-subtitle>
                </v-list-item>
              </v-list>
            </v-card-text>
          </v-card>

          <v-card class="gr-card mt-4" variant="outlined">
            <v-card-title class="gr-card-title">
              Latest Activity
              <span class="gr-card-badge">{{ store.actionFeed.length }}</span>
            </v-card-title>
            <v-card-text class="gr-card-text">
              <div class="gr-feed">
                <article v-for="item in store.actionFeed.slice(0, 6)" :key="item.id" class="gr-feed-item">
                  <strong class="gr-feed-title">{{ item.title }}</strong>
                  <p class="gr-feed-detail">{{ item.detail }}</p>
                  <small class="gr-feed-time">{{ item.time }}</small>
                </article>
                <p v-if="store.actionFeed.length === 0" class="gr-empty">No activity yet. Start with acceptance.</p>
              </div>
            </v-card-text>
          </v-card>
        </div>
      </v-navigation-drawer>

      <v-main class="gr-main">
        <v-container class="gr-container" fluid>
          <slot />
        </v-container>
      </v-main>

      <!-- Toast Notification -->
      <div v-if="toastText" class="gr-toast" :class="`toast-${toastType}`">
        <span>{{ toastText }}</span>
      </div>

      <!-- RL-only Task Actions Panel -->
      <div v-if="debugTaskActions" class="task-actions-panel gr-task-panel" data-testid="grant-review-task-panel">
        <button type="button" class="gr-task-toggle" data-testid="grant-review-task-toggle" @click="taskPanelOpen = !taskPanelOpen">
          {{ taskPanelOpen ? 'Hide' : 'Show' }} Task Actions
        </button>
        <div v-if="taskPanelOpen" class="gr-task-groups">
          <div class="gr-task-group">
            <p class="gr-task-group-label">Easy Tasks</p>
            <div class="gr-task-btns">
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-easy-001" @click="store.rlHelperEasy001()">E001 Latest Submission</button>
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-easy-002" @click="store.rlHelperEasy002()">E002 Assigned Review</button>
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-easy-003" @click="store.rlHelperEasy003()">E003 Expert Specialty</button>
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-easy-004" @click="store.rlHelperEasy004()">E004 Sort Funding</button>
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-easy-005" @click="store.rlHelperEasy005()">E005 View Abstract</button>
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-easy-006" @click="store.rlHelperEasy006()">E006 Filter Status</button>
            </div>
          </div>
          <div class="gr-task-group">
            <p class="gr-task-group-label">Medium Tasks</p>
            <div class="gr-task-btns">
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-medium-001" @click="store.rlHelperMedium001()">M001 Round Scoring</button>
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-medium-002" @click="store.rlHelperMedium002()">M002 Avoidance</button>
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-medium-003" @click="store.rlHelperMedium003()">M003 Round Results</button>
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-medium-004" @click="store.rlHelperMedium004()">M004 Audit Log</button>
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-medium-005" @click="store.rlHelperMedium005()">M005 Add Comment</button>
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-medium-006" @click="store.rlHelperMedium006()">M006 Compare</button>
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-medium-007" @click="store.rlHelperMedium007()">M007 Export CSV</button>
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-medium-008" @click="store.rlHelperMedium008()">M008 Secondary Reviewer</button>
            </div>
          </div>
          <div class="gr-task-group">
            <p class="gr-task-group-label">Hard Tasks</p>
            <div class="gr-task-btns">
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-hard-001" @click="store.rlHelperHard001()">H001 Full Cycle</button>
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-hard-002" @click="store.rlHelperHard002()">H002 Manage Experts</button>
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-hard-003" @click="store.rlHelperHard003()">H003 Multi-Round Analysis</button>
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-hard-004" @click="store.rlHelperHard004()">H004 Bulk Processing</button>
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-hard-005" @click="store.rlHelperHard005()">H005 Reconsideration</button>
              <button type="button" class="gr-task-btn" data-testid="grant-review-act-hard-006" @click="store.rlHelperHard006()">H006 Configure Round</button>
            </div>
          </div>
        </div>
      </div>
    </v-layout>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useDisplay } from 'vuetify'
  import GrantReviewStatusChip from '@/apps/grant-review/components/GrantReviewStatusChip.vue'
  import { grantReviewNavItems } from '@/apps/grant-review/data/grantReviewMock'
  import { useGrantReviewStore } from '@/apps/grant-review/stores/grantReview'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const route = useRoute()
  const display = useDisplay()
  const store = useGrantReviewStore()

  const drawer = ref(false)
  const taskPanelOpen = ref(false)
  const debugTaskActions = computed(() => String(route.query.debug_task_actions || '') === '1')
  const navItems = computed(() => grantReviewNavItems)
  const selectedBatch = computed(() => store.selectedBatch)
  const batchOptions = computed(() => (store.batches || []).map(b => ({ title: b.label, value: b.id })))

  const toastText = ref('')
  const toastType = ref('success')
  let toastTimer = null

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  onMounted(() => {
    store.bootstrap({ force: String(route.query.fresh || '') === '1' })
    drawer.value = display.mdAndUp.value
    eventBus.on('apps:grant-review:toast', ({ message, type }) => {
      showToast(message, type || 'success')
    })
    const actionEvents = [
      'apps:grant-review:view_home',
      'apps:grant-review:reset_demo',
      'apps:grant-review:set_batch',
      'apps:grant-review:update_acceptance',
      'apps:grant-review:add_assignment',
      'apps:grant-review:remove_assignment',
      'apps:grant-review:create_avoidance',
      'apps:grant-review:resolve_avoidance',
      'apps:grant-review:set_score',
      'apps:grant-review:submit_round',
      'apps:grant-review:publish_announcement',
      'apps:grant-review:generate_announcement_draft',
      'apps:grant-review:file_objection',
      'apps:grant-review:resolve_objection',
      'apps:grant-review:switch_user',
      'apps:grant-review:add_user',
      'apps:grant-review:delete_user',
      'apps:grant-review:add_expert',
      'apps:grant-review:delete_expert',
      'apps:grant-review:export_report',
    ]
    for (const eventName of actionEvents) {
      eventBus.on(eventName, () => {
        // Action event received
      })
    }
  })

  function isActive (path) {
    const current = String(route.path || '')
    if (path === '/apps/grant-review') return current === path
    return current === path || current.startsWith(`${path}/`)
  }
</script>

<style scoped>
.gr-root {
  --gr-ink: rgba(10, 24, 56, 0.92);
  --gr-muted: rgba(10, 24, 56, 0.64);
  --gr-border: rgba(190, 154, 82, 0.22);
  --gr-surface: rgba(255, 255, 255, 0.86);
  --gr-surface-2: rgba(247, 248, 252, 0.88);
  --gr-navy: #0b1b3a;
  --gr-navy-2: #112b56;
  --gr-gold: #be9a52;
  --gr-gold-2: #d6bf7e;
  min-height: 100vh;
  color: var(--gr-ink);
  background:
    radial-gradient(860px 520px at 14% -6%, rgba(17, 43, 86, 0.22), transparent 58%),
    radial-gradient(680px 420px at 90% 10%, rgba(190, 154, 82, 0.16), transparent 60%),
    linear-gradient(180deg, #f6f7fb 0%, #eef1f7 100%);
}

.gr-layout {
  min-height: 100vh;
}

.gr-appbar {
  background: rgba(248, 250, 255, 0.78);
  border-bottom: 1px solid rgba(17, 43, 86, 0.10);
  backdrop-filter: blur(10px);
}

.gr-appbar-inner {
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1.2fr) auto;
  align-items: start;
  gap: 14px;
  padding: 10px 18px 8px;
  position: relative;
}

.gr-menu-btn {
  position: absolute;
  left: 8px;
  top: 10px;
  border-radius: 12px;
}

.gr-brand {
  min-width: 0;
}

.gr-eyebrow {
  margin: 0;
  font-size: 0.72rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: rgba(17, 43, 86, 0.72);
}

.gr-h1 {
  margin: 4px 0 0;
  font-size: clamp(22px, 2.2vw, 30px);
  letter-spacing: -0.03em;
  font-family: ui-serif, Georgia, "Times New Roman", serif;
  color: rgba(11, 27, 58, 0.94);
}

.gr-subtitle {
  margin: 6px 0 0;
  color: var(--gr-muted);
  font-size: 0.9rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.gr-meta {
  display: grid;
  gap: 10px;
  align-content: start;
}

.gr-batch {
  display: grid;
  grid-template-columns: 60px minmax(0, 1fr);
  align-items: center;
  gap: 10px;
}

.gr-mini-label {
  margin: 0;
  font-size: 0.78rem;
  color: rgba(17, 43, 86, 0.66);
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.gr-select :deep(.v-field) {
  border-radius: 14px;
  border-color: rgba(190, 154, 82, 0.34);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.86), rgba(247, 248, 252, 0.86));
}

.gr-chips {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.gr-chip {
  border: 1px solid rgba(190, 154, 82, 0.22);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.86), rgba(245, 246, 252, 0.86));
  color: rgba(10, 24, 56, 0.82);
}

.gr-chip-tone {
  border-color: rgba(17, 43, 86, 0.16);
}

.gr-chip-strong {
  margin-left: 8px;
  color: rgba(17, 43, 86, 0.9);
  font-weight: 720;
}

.gr-audit-note {
  display: inline-flex;
  align-items: center;
  padding: 4px 10px;
  border-radius: 999px;
  border: 1px solid rgba(190, 154, 82, 0.14);
  background: rgba(190, 154, 82, 0.06);
  color: rgba(10, 24, 56, 0.44);
  font-size: 0.72rem;
  letter-spacing: 0.04em;
}

.gr-actions {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.gr-btn {
  border-radius: 12px;
  min-height: 44px;
}

.gr-btn:focus-visible {
  outline: 2px solid rgba(190, 154, 82, 0.6);
  outline-offset: 2px;
}

.gr-btn-primary {
  background: linear-gradient(180deg, rgba(11, 27, 58, 0.96), rgba(17, 43, 86, 0.96));
  color: rgba(255, 255, 255, 0.96);
  border: 1px solid rgba(190, 154, 82, 0.42);
  box-shadow: 0 2px 8px rgba(11, 27, 58, 0.2);
}

.gr-btn-primary:hover {
  background: linear-gradient(180deg, rgba(17, 43, 86, 0.98), rgba(23, 55, 102, 0.98));
  box-shadow: 0 4px 16px rgba(11, 27, 58, 0.25);
}

.gr-drawer {
  background: rgba(248, 250, 255, 0.72);
  border-right: 1px solid rgba(17, 43, 86, 0.10);
  backdrop-filter: blur(10px);
}

.gr-drawer-body {
  padding: 14px 14px 18px;
}

.gr-card {
  border-radius: 18px;
  border-color: var(--gr-border);
  background: var(--gr-surface);
  transition: box-shadow 0.25s ease, transform 0.25s ease;
}

.gr-card:hover {
  box-shadow: 0 8px 24px rgba(17, 43, 86, 0.1);
  transform: translateY(-2px);
}

.gr-card-title {
  font-weight: 760;
  letter-spacing: -0.01em;
  color: rgba(11, 27, 58, 0.92);
}

.gr-card-text {
  color: var(--gr-muted);
}

.gr-card-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 26px;
  height: 22px;
  padding: 0 8px;
  border-radius: 999px;
  border: 1px solid rgba(190, 154, 82, 0.28);
  background: rgba(255, 255, 255, 0.72);
  color: rgba(11, 27, 58, 0.78);
  font-weight: 730;
}

.gr-batch-window,
.gr-batch-committee {
  margin: 0;
  line-height: 1.55;
}

.gr-batch-committee {
  margin-top: 6px;
}

.gr-nav :deep(.v-list-item) {
  border: 1px solid transparent;
}

.gr-nav :deep(.v-list-item--active) {
  border-color: rgba(190, 154, 82, 0.50);
  background: rgba(255, 251, 239, 0.82);
  box-shadow: 0 0 0 2px rgba(190, 154, 82, 0.15);
}

.gr-nav :deep(.v-list-item--active .v-list-item-title) {
  color: rgba(11, 27, 58, 0.95);
  font-weight: 800;
}

.gr-nav :deep(.v-list-item--active .v-list-item-subtitle) {
  color: rgba(10, 24, 56, 0.72);
}

.gr-nav-title {
  font-weight: 720;
  color: rgba(11, 27, 58, 0.88);
}

.gr-nav-subtitle {
  color: rgba(10, 24, 56, 0.60);
}

.gr-feed {
  display: grid;
  gap: 10px;
}

.gr-feed-item {
  padding: 10px 10px;
  border-radius: 16px;
  border: 1px solid rgba(17, 43, 86, 0.10);
  background: rgba(255, 255, 255, 0.70);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}

.gr-feed-item:hover {
  box-shadow: 0 4px 12px rgba(17, 43, 86, 0.1);
  transform: translateY(-1px);
}

.gr-feed-title {
  display: block;
  color: rgba(11, 27, 58, 0.90);
}

.gr-feed-detail {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.64);
  line-height: 1.5;
}

.gr-feed-time {
  display: block;
  margin-top: 6px;
  color: rgba(10, 24, 56, 0.50);
}

.gr-empty {
  margin: 0;
  color: rgba(10, 24, 56, 0.56);
}

.gr-main {
  padding-top: 94px;
}

.gr-container {
  padding: 18px 18px 26px;
  max-width: 1240px;
}

@media (max-width: 900px) {
  .gr-appbar-inner {
    grid-template-columns: 1fr;
    gap: 12px;
    padding-left: 52px;
  }

  .gr-chips {
    grid-template-columns: 1fr;
  }

  .gr-actions {
    justify-content: flex-start;
  }
}

/* ===== Toast Notification ===== */
.gr-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  animation: gr-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
  text-align: center;
  max-width: 90vw;
}

.gr-toast.toast-success {
  background: linear-gradient(145deg, #be9a52 0%, #9a7d3a 100%);
  color: #fff;
  border: 1px solid rgba(190, 154, 82, 0.4);
}

.gr-toast.toast-error {
  background: linear-gradient(145deg, #dc3545 0%, #a71d2a 100%);
  color: #fff;
  border: 1px solid rgba(220, 53, 69, 0.4);
}

@keyframes gr-toast-in {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

/* RL-only task actions panel */
.gr-task-panel {
  position: fixed;
  bottom: 16px;
  right: 16px;
  z-index: 9999;
  max-width: 520px;
  max-height: 70vh;
  overflow-y: auto;
  background: rgba(255, 255, 255, 0.98);
  border-radius: 12px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.18);
  border: 1px solid rgba(190, 154, 82, 0.35);
}

.gr-task-toggle {
  width: 100%;
  padding: 10px 14px;
  background: linear-gradient(180deg, rgba(11, 27, 58, 0.96), rgba(17, 43, 86, 0.96));
  color: rgba(255, 255, 255, 0.96);
  border: none;
  border-radius: 12px 12px 0 0;
  font-weight: 700;
  cursor: pointer;
  text-align: left;
}

.gr-task-groups {
  padding: 12px;
  display: grid;
  gap: 12px;
}

.gr-task-group-label {
  margin: 0;
  font-size: 0.72rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(17, 43, 86, 0.72);
  font-weight: 700;
}

.gr-task-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 6px;
}

.gr-task-btn {
  padding: 6px 10px;
  border-radius: 8px;
  background: rgba(245, 247, 255, 0.95);
  border: 1px solid rgba(17, 43, 86, 0.14);
  color: rgba(11, 27, 58, 0.9);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.gr-task-btn:hover {
  background: rgba(255, 251, 239, 0.95);
  border-color: rgba(190, 154, 82, 0.6);
  transform: translateY(-1px);
}

@media (max-width: 600px) {
  .gr-task-panel {
    left: 12px;
    right: 12px;
    bottom: 12px;
    max-width: none;
  }
}
</style>
