<template>
  <v-container class="history-page" data-testid="learning-history-page" fluid>
    <div class="bg-grid" />
    <div class="bg-orb bg-orb--1" />
    <div class="bg-orb bg-orb--2" />

    <v-row align="center" class="mb-4" justify="space-between">
      <div class="page-hero">
        <div class="breadcrumb">
          <button class="breadcrumb-link" @click="router.push('/apps/learning-hub')">Today's Learning</button>
          <svg class="breadcrumb-sep" fill="none" viewBox="0 0 12 12"><path
            d="M4 2l4 4-4 4"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.2"
          /></svg>
          <span class="breadcrumb-current">Learning History</span>
        </div>
        <h1 class="page-title">Where Did I Leave Off</h1>
        <p class="page-subtitle">Resume your learning progress anytime</p>
      </div>
      <div class="d-flex ga-2 nav-btns">
        <v-btn variant="text" @click="router.push('/apps/learning-hub')">Today's Learning</v-btn>
        <v-btn variant="text" @click="router.push('/apps/learning-hub/challenge')">Weekly Challenge</v-btn>
      </div>
    </v-row>

    <v-alert
      v-if="restoreNote"
      class="mb-4 lh-alert"
      data-testid="learning-history-restore-note"
      density="comfortable"
      type="success"
      variant="tonal"
    >
      {{ restoreNote }}
      <template #append>
        <v-btn size="small" variant="text" @click="router.push(restoredRoute || '/apps/learning-hub')">Go to previous page</v-btn>
      </template>
    </v-alert>

    <!-- History Stats -->
    <div class="history-stats" :class="{ 'history-stats--empty': historyEntries.length === 0 }">
      <div class="history-stat">
        <svg class="history-stat__icon" fill="none" viewBox="0 0 20 20"><rect
          height="12"
          rx="3"
          stroke="currentColor"
          stroke-width="1.5"
          width="16"
          x="2"
          y="4"
        /><path
          d="M6 9l3 2.5L14 7"
          stroke="#E8634A"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="1.5"
        /></svg>
        <div>
          <span class="history-stat__val">{{ historyEntries.length }}</span>
          <span class="history-stat__lbl">History entries</span>
        </div>
      </div>
      <div class="history-stat">
        <svg class="history-stat__icon" fill="none" viewBox="0 0 20 20"><path d="M10 2L12.4 7.3L18 8.2L14 12.3L14.9 18L10 15.3L5.1 18L6 12.3L2 8.2L7.6 7.3L10 2Z" fill="#F5A623" /></svg>
        <div>
          <span class="history-stat__val">{{ store.studyHealth.completedModules }}</span>
          <span class="history-stat__lbl">Completed Modules</span>
        </div>
      </div>
      <div class="history-stat">
        <svg class="history-stat__icon" fill="none" viewBox="0 0 20 20"><path
          d="M2 10l6 6 10-12"
          stroke="#2B8C6F"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="1.5"
        /></svg>
        <div>
          <span class="history-stat__val">{{ store.reviewCompletedCount }}</span>
          <span class="history-stat__lbl">Reviews Completed</span>
        </div>
      </div>
    </div>

    <!-- History List Card -->
    <v-card class="history-card" data-testid="learning-history-list" elevation="0">
      <div class="history-card__accent" />
      <div class="history-card__header">
        <div class="history-card__title-row">
          <svg class="history-card__icon" fill="none" viewBox="0 0 20 20"><circle
            cx="10"
            cy="10"
            r="7"
            stroke="currentColor"
            stroke-width="1.5"
          /><path d="M10 5.5v4.5l2.5 1.5" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" /></svg>
          <span>History</span>
        </div>
        <span class="history-card__count">{{ historyEntries.length }} entries</span>
      </div>
      <v-divider />
      <div class="history-list">
        <div
          v-for="(entry, idx) in historyEntries"
          :key="entry.id"
          class="history-item"
          :style="{ '--entrance-delay': idx * 40 + 'ms' }"
        >
          <div class="history-item__timeline">
            <div class="history-item__dot" />
            <div v-if="idx < historyEntries.length - 1" class="history-item__line" />
          </div>
          <div class="history-item__content">
            <div class="history-item__header">
              <p class="history-item__title">{{ entry.title }}</p>
              <span class="history-item__time">{{ formatTime(entry.at) }}</span>
            </div>
            <p class="history-item__detail">{{ entry.detail }}</p>
          </div>
          <v-btn
            class="btn-restore"
            color="primary"
            :data-testid="`learning-history-restore-${entry.id}`"
            :disabled="restoringId !== ''"
            :loading="restoringId === entry.id"
            size="small"
            variant="flat"
            @click="restoreEntry(entry.id)"
          >
            {{ restoringId === entry.id ? 'Restoring...' : 'Resume Here' }}
          </v-btn>
        </div>

        <div v-if="historyEntries.length === 0" class="history-empty">
          <svg class="history-empty__art" fill="none" viewBox="0 0 80 80">
            <circle
              cx="40"
              cy="40"
              fill="rgba(232,99,74,0.06)"
              r="36"
              stroke="rgba(232,99,74,0.15)"
              stroke-width="2"
            />
            <path d="M28 30h24M28 40h18M28 50h12" stroke="rgba(232,99,74,0.3)" stroke-linecap="round" stroke-width="3" />
            <circle cx="56" cy="50" fill="rgba(232,99,74,0.15)" r="8" />
            <path d="M53 50h6M56 47v6" stroke="rgba(232,99,74,0.5)" stroke-linecap="round" stroke-width="2" />
          </svg>
          <p class="history-empty__title">No learning history yet</p>
          <p class="history-empty__sub">Complete an action in a course or quiz page first, then come back to view your history.</p>
        </div>
      </div>
    </v-card>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useLearningHubStore } from '@/apps/learning-hub/stores/learningHub'

  const store = useLearningHubStore()
  const router = useRouter()
  const restoreNote = ref('')
  const restoredRoute = ref('')
  const restoringId = ref('')

  const historyEntries = computed(() => store.actionHistory || [])

  function restoreEntry (entryId = '') {
    if (restoringId.value) return
    restoringId.value = entryId
    const entry = historyEntries.value.find(item => item.id === entryId)
    restoredRoute.value = store.restoreAction(entryId) || '/apps/learning-hub'
    restoreNote.value = entry ? `Located at "${entry.title}", you can continue learning.` : 'Located at previous position.'
    setTimeout(() => {
      restoringId.value = ''
    }, 400)
  }

  function formatTime (value) {
    if (!value) return ''
    const date = new Date(value)
    return date.toLocaleString('en-US', { hour12: false, month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
  }

  onMounted(async () => {
    await store.prepareEntry()
    store.viewHistory()
  })
</script>

<style scoped>
.history-page {
  position: relative;
  max-width: 1240px;
  margin: 0 auto;
  padding: 18px 14px 24px;
  background:
    radial-gradient(circle at 95% 5%, rgba(232, 99, 74, 0.08) 0%, transparent 40%),
    radial-gradient(circle at 5% 90%, rgba(74, 144, 217, 0.06) 0%, transparent 35%),
    linear-gradient(180deg, #FFF9F6 0%, #FFFCF9 50%, #F7F4F0 100%);
  min-height: 100vh;
  overflow: hidden;
}

.bg-grid {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background-image:
    linear-gradient(rgba(232,99,74,0.022) 1px, transparent 1px),
    linear-gradient(90deg, rgba(232,99,74,0.022) 1px, transparent 1px);
  background-size: 40px 40px;
  mask-image: radial-gradient(ellipse at center, black 0%, transparent 70%);
  -webkit-mask-image: radial-gradient(ellipse at center, black 0%, transparent 70%);
}

.bg-orb {
  position: fixed;
  border-radius: 50%;
  pointer-events: none;
  z-index: 0;
}

.bg-orb--1 {
  top: -80px;
  right: -80px;
  width: 320px;
  height: 320px;
  background: radial-gradient(circle, rgba(232,99,74,0.07) 0%, transparent 70%);
}

.bg-orb--2 {
  bottom: 40px;
  left: -60px;
  width: 240px;
  height: 240px;
  background: radial-gradient(circle, rgba(74,144,217,0.06) 0%, transparent 70%);
}

/* Hero */
.page-hero { position: relative; z-index: 1; }

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}

.breadcrumb-link {
  background: none;
  border: none;
  padding: 0;
  font-size: 0.78rem;
  color: rgba(232,99,74,0.7);
  font-weight: 600;
  cursor: pointer;
  transition: color 0.15s;
}

.breadcrumb-link:hover { color: #E8634A; }

.breadcrumb-sep {
  width: 12px;
  height: 12px;
  color: rgba(43,36,32,0.3);
}

.breadcrumb-current {
  font-size: 0.78rem;
  color: rgba(43,36,32,0.5);
  font-weight: 500;
}

.page-label {
  margin: 0;
  font-size: 0.74rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(232, 99, 74, 0.7);
  font-weight: 600;
}

.page-title {
  margin: 4px 0 0;
  font-size: 1.85rem;
  font-weight: 900;
  color: #2B2420;
  letter-spacing: -0.02em;
}

.page-subtitle {
  margin: 6px 0 0;
  font-size: 0.82rem;
  color: rgba(43,36,32,0.5);
}

.nav-btns { flex-shrink: 0; position: relative; z-index: 1; }

/* Alert */
.lh-alert {
  border-radius: 14px !important;
  border: 1px solid rgba(43,140,111,0.15) !important;
  font-size: 0.85rem !important;
  position: relative;
  z-index: 1;
}

/* History Stats */
.history-stats {
  display: flex;
  gap: 14px;
  margin-bottom: 20px;
  position: relative;
  z-index: 1;
  animation: slide-in 0.4s ease-out both;
}

@keyframes slide-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

.history-stat {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  border-radius: 16px;
  background: rgba(255,255,255,0.97);
  border: 1px solid rgba(232,99,74,0.08);
  box-shadow: 0 4px 20px rgba(232,99,74,0.07);
}

.history-stat__icon {
  width: 20px;
  height: 20px;
  flex-shrink: 0;
}

.history-stat__val {
  display: block;
  font-size: 1.2rem;
  font-weight: 900;
  color: #2B2420;
  letter-spacing: -0.02em;
  line-height: 1;
}

.history-stat__lbl {
  display: block;
  font-size: 0.7rem;
  color: rgba(43,36,32,0.5);
  margin-top: 2px;
}

/* History Card */
.history-card {
  position: relative;
  border-radius: 20px;
  background: rgba(255,255,255,0.97);
  border: 1.5px solid rgba(232,99,74,0.1);
  box-shadow: 0 4px 24px rgba(232,99,74,0.07);
  overflow: hidden;
}

.history-card__accent {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #E8634A, #F5A623, #FF8A65);
}

.history-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px 14px;
}

.history-card__title-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 1rem;
  font-weight: 800;
  color: #2B2420;
}

.history-card__icon {
  width: 18px;
  height: 18px;
  color: #E8634A;
}

.history-card__count {
  font-size: 0.72rem;
  color: rgba(43,36,32,0.5);
  font-weight: 600;
}

/* History List */
.history-list {
  padding: 12px 20px 20px;
}

.history-item {
  display: flex;
  gap: 14px;
  animation: history-in 0.4s ease-out both;
  animation-delay: var(--entrance-delay, 0ms);
}

@keyframes history-in {
  from { opacity: 0; transform: translateX(-8px); }
  to { opacity: 1; transform: translateX(0); }
}

.history-item__timeline {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 4px;
  flex-shrink: 0;
}

.history-item__dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #E8634A;
  border: 2px solid rgba(232,99,74,0.2);
  flex-shrink: 0;
  box-shadow: 0 0 0 3px rgba(232,99,74,0.1);
}

.history-item__line {
  width: 2px;
  flex: 1;
  min-height: 30px;
  background: rgba(232,99,74,0.15);
  margin-top: 4px;
}

.history-item__content {
  flex: 1;
  min-width: 0;
  padding-bottom: 16px;
}

.history-item__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 4px;
}

.history-item__title {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 700;
  color: #2B2420;
}

.history-item__time {
  font-size: 0.7rem;
  color: rgba(43,36,32,0.4);
  font-weight: 500;
  white-space: nowrap;
}

.history-item__detail {
  margin: 0;
  font-size: 0.8rem;
  color: rgba(43,36,32,0.5);
  line-height: 1.5;
}

.history-item__action {
  display: flex;
  align-items: flex-start;
  flex-shrink: 0;
}

.btn-restore {
  border-radius: 999px !important;
  font-weight: 700 !important;
  font-size: 0.75rem !important;
  flex-shrink: 0;
}

/* History Empty */
.history-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 20px;
}

.history-empty__art { width: 80px; height: 80px; margin-bottom: 12px; }
.history-empty__title { margin: 0 0 4px; font-size: 1rem; font-weight: 700; color: rgba(43,36,32,0.6); }
.history-empty__sub { margin: 0; font-size: 0.82rem; color: rgba(43,36,32,0.4); text-align: center; }

/* Responsive */
@media (max-width: 600px) {
  .history-stats { flex-wrap: wrap; }
  .history-item { flex-direction: column; gap: 8px; }
  .history-item__timeline { flex-direction: row; padding-top: 0; }
  .history-item__line { display: none; }
  .history-item__action { width: 100%; }
  .history-item__action .v-btn { width: 100%; }
}
</style>
