<template>
  <section class="pool" data-testid="lab-trace-sample-pool">
    <header class="pool-head">
      <div>
        <div class="kicker">Sample Pool</div>
        <h2 class="title">Today's Samples</h2>
        <p class="subtitle">Select a sample on the left, the right panel shows batch, review, and destruction closure.</p>
      </div>
    </header>

    <v-alert
      v-if="store.error"
      class="mb-3"
      data-testid="lab-trace-error"
      type="error"
      variant="tonal"
    >
      {{ store.error }}
    </v-alert>

    <v-alert
      v-if="store.lastActionText"
      class="mb-3"
      data-testid="lab-trace-last-action"
      type="info"
      variant="tonal"
    >
      {{ store.lastActionText }}
    </v-alert>

    <v-text-field
      v-model="keyword"
      class="mb-3"
      clearable
      data-testid="lab-trace-search"
      density="compact"
      hide-details
      label="Search samples"
      prepend-inner-icon="mdi-magnify"
    />

    <div class="filter-row mb-3">
      <v-chip-group
        :model-value="store.sampleFilter"
        selected-class="bg-primary text-white"
        @update:model-value="store.setSampleFilter"
      >
        <v-chip value="all">All</v-chip>
        <v-chip value="active">On Chain</v-chip>
        <v-chip value="review">Pending Review</v-chip>
        <v-chip value="store">Storage</v-chip>
        <v-chip value="destroy">Destruction</v-chip>
      </v-chip-group>
    </div>

    <div class="list-shell" data-testid="lab-trace-sample-list">
      <v-list class="list" density="comfortable" lines="three">
        <v-list-item
          v-for="sample in visibleSamples"
          :key="sample.id"
          :active="sample.id === store.selectedSampleId"
          class="sample-item"
          rounded="lg"
          @click="store.selectSample(sample.id)"
        >
          <template #prepend>
            <div class="dot" :class="toneClass(sample)" />
          </template>

          <v-list-item-title class="item-title">
            <span class="code">{{ sample.code }}</span>
            <span class="patient">{{ sample.patient }}</span>
          </v-list-item-title>

          <v-list-item-subtitle class="item-subtitle">
            {{ sample.specimenType }} · {{ sample.department }} · {{ sample.priority }}
          </v-list-item-subtitle>

          <template #append>
            <span v-if="sample.id === store.selectedSampleId" class="selected-indicator">
              <svg
                fill="none"
                height="16"
                stroke="currentColor"
                stroke-width="2.5"
                viewBox="0 0 24 24"
                width="16"
              >
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </span>
            <div class="chips">
              <span class="chip stage" :class="stageTone(sample.stage)">{{ sample.stage }}</span>
              <span v-if="sample.batchNo" class="chip meta">Batch {{ sample.batchNo }}</span>
              <span v-if="sample.qcStatus === 'Out of Control'" class="chip danger">Out of Control</span>
              <span v-else-if="sample.qcStatus === 'Pending Entry'" class="chip warn">Pending Entry</span>
              <span v-if="sample.reviewStatus && sample.reviewStatus !== 'Pending Review'" class="chip warn">{{ sample.reviewStatus }}</span>
              <span v-if="sample.destructionStatus && sample.destructionStatus !== 'Not Applied'" class="chip danger">{{ sample.destructionStatus }}</span>
            </div>
          </template>
        </v-list-item>
      </v-list>

      <div v-if="visibleSamples.length === 0" class="empty">
        <div class="empty-icon">
          <svg
            fill="none"
            height="32"
            stroke="currentColor"
            stroke-width="1.5"
            viewBox="0 0 24 24"
            width="32"
          >
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            <path d="M12 12v4M12 12l2 2m-2-2l-2 2" />
          </svg>
        </div>
        <p v-if="keyword">No samples matching "{{ keyword }}"</p>
        <p v-else>No samples match the current filter</p>
        <p class="empty-hint">Try switching filters or add a new sample below</p>
      </div>
    </div>

    <v-divider class="my-4" />

    <section class="quick-add" data-testid="lab-trace-sample-add">
      <div class="section-head">
        <h3>Quick Add</h3>
        <p>New samples start from "Collection" node, entering subsequent handoff and testing flow.</p>
      </div>

      <v-text-field
        v-model="draft.code"
        class="mb-2"
        density="compact"
        hide-details
        label="Sample Code (optional)"
      />
      <v-text-field
        v-model="draft.patient"
        class="mb-2"
        density="compact"
        hide-details
        label="Patient"
      />
      <v-text-field
        v-model="draft.specimenType"
        class="mb-2"
        density="compact"
        hide-details
        label="Specimen Type"
      />
      <v-text-field
        v-model="draft.department"
        class="mb-2"
        density="compact"
        hide-details
        label="Department"
      />
      <v-select
        v-model="draft.priority"
        class="mb-2"
        density="compact"
        hide-details
        :items="['Routine', 'Urgent', 'High Priority']"
        label="Priority"
      />
      <v-textarea
        v-model="draft.note"
        auto-grow
        class="mb-3"
        density="compact"
        hide-details
        label="Note"
        rows="2"
      />

      <v-btn
        block
        color="primary"
        :disabled="!draft.patient.trim() || !draft.specimenType.trim() || addLoading"
        :loading="addLoading"
        variant="tonal"
        @click="create"
      >
        <template v-if="addLoading">Adding...</template>
        <template v-else>Add Sample</template>
      </v-btn>
    </section>
  </section>
</template>

<script setup>
  import { computed, reactive, ref } from 'vue'
  import { useLabTraceStore } from '@/apps/lab-trace/stores/labTrace'

  const store = useLabTraceStore()
  const keyword = ref('')

  const draft = reactive({
    code: '',
    patient: '',
    specimenType: '',
    department: '',
    priority: 'Routine',
    note: '',
  })
  const addLoading = ref(false)

  const visibleSamples = computed(() => {
    const key = keyword.value.trim().toLowerCase()
    const base = store.filteredSamples || []
    if (!key) return base
    return base.filter(sample => {
      const haystack = [
        sample.code,
        sample.patient,
        sample.specimenType,
        sample.department,
        sample.stage,
        sample.batchNo,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
      return haystack.includes(key)
    })
  })

  function toneClass (sample) {
    if (!sample) return 'safe'
    if (sample.qcStatus === 'Out of Control' || sample.reviewStatus === 'Invalid') return 'danger'
    if (sample.reviewStatus === 'Anomaly Review' || sample.reviewStatus === 'Retest') return 'warning'
    if (sample.stage === 'Destruction') return 'danger'
    if (['Allocation', 'Detection', 'Review'].includes(sample.stage)) return 'warning'
    return 'safe'
  }

  function stageTone (stage = '') {
    if (stage === 'Destruction') return 'danger'
    if (['Allocation', 'Detection', 'Review'].includes(stage)) return 'warning'
    return 'safe'
  }

  function create () {
    if (addLoading.value) return
    addLoading.value = true
    setTimeout(() => {
      store.createSample({
        code: draft.code.trim(),
        patient: draft.patient.trim(),
        specimenType: draft.specimenType.trim(),
        department: draft.department.trim(),
        priority: draft.priority,
        note: draft.note.trim(),
      })
      addLoading.value = false
      draft.code = ''
      draft.patient = ''
      draft.specimenType = ''
      draft.department = ''
      draft.priority = 'Routine'
      draft.note = ''
    }, 300)
  }
</script>

<style scoped>
.pool {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.pool-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.kicker {
  color: var(--lt-safe);
  font-weight: 800;
  letter-spacing: 0.08em;
  font-size: 0.78rem;
  text-transform: uppercase;
}

.title {
  margin: 6px 0 0;
  font-size: 1.2rem;
  line-height: 1.15;
}

.subtitle {
  margin: 8px 0 0;
  color: var(--lt-muted);
  line-height: 1.45;
  font-size: 0.92rem;
}

.list-shell {
  border: 1px solid var(--lt-border);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.64);
  padding: 6px;
}

.list {
  background: transparent;
}

.sample-item {
  margin: 6px 0;
  border: 1px solid transparent;
}

.sample-item.v-list-item--active {
  border-color: var(--lt-safe);
  background: rgba(31, 122, 87, 0.1) !important;
  box-shadow: 0 4px 12px rgba(31, 122, 87, 0.18);
}

.selected-indicator {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background: var(--lt-safe);
  color: #fff;
  flex-shrink: 0;
  animation: pulse-selected 1.5s ease-in-out infinite;
}

@keyframes pulse-selected {
  0%, 100% { transform: scale(1); }
  50% { transform: scale(1.1); }
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 999px;
  margin-right: 10px;
  box-shadow: 0 0 0 4px rgba(31, 122, 87, 0.08);
}

.dot.safe {
  background: var(--lt-safe);
  box-shadow: 0 0 0 4px rgba(31, 122, 87, 0.12);
}

.dot.warning {
  background: var(--lt-warning);
  box-shadow: 0 0 0 4px rgba(127, 94, 20, 0.12);
}

.dot.danger {
  background: var(--lt-danger);
  box-shadow: 0 0 0 4px rgba(185, 66, 66, 0.12);
}

.item-title {
  display: flex;
  gap: 10px;
  align-items: baseline;
}

.code {
  font-weight: 800;
}

.patient {
  color: color-mix(in srgb, var(--lt-ink) 72%, white);
  font-weight: 600;
}

.item-subtitle {
  color: var(--lt-muted);
}

.chips {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  justify-content: flex-end;
  align-items: center;
  max-width: 220px;
}

.chip {
  display: inline-flex;
  align-items: center;
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 0.76rem;
  border: 1px solid var(--lt-border);
  background: rgba(255, 255, 255, 0.88);
  white-space: nowrap;
}

.chip.stage.safe {
  border-color: color-mix(in srgb, var(--lt-safe) 22%, transparent);
  color: var(--lt-safe);
}

.chip.stage.warning {
  border-color: color-mix(in srgb, var(--lt-warning) 24%, transparent);
  color: var(--lt-warning);
}

.chip.stage.danger {
  border-color: color-mix(in srgb, var(--lt-danger) 24%, transparent);
  color: var(--lt-danger);
}

.chip.warn {
  border-color: color-mix(in srgb, var(--lt-warning) 22%, transparent);
  color: var(--lt-warning);
}

.chip.danger {
  border-color: color-mix(in srgb, var(--lt-danger) 22%, transparent);
  color: var(--lt-danger);
}

.chip.meta {
  color: color-mix(in srgb, var(--lt-ink) 70%, white);
}

.empty {
  padding: 14px 12px;
  color: var(--lt-muted);
  text-align: center;
}

.empty-icon {
  color: var(--lt-muted);
  opacity: 0.5;
  margin-bottom: 8px;
}

.empty p {
  margin: 4px 0;
  font-size: 0.9rem;
}

.empty-hint {
  color: var(--lt-safe) !important;
  font-size: 0.82rem !important;
  font-weight: 600;
}

.quick-add .section-head h3 {
  margin: 0;
  font-size: 1rem;
}

.quick-add .section-head p {
  margin: 8px 0 0;
  color: var(--lt-muted);
  font-size: 0.9rem;
  line-height: 1.45;
}
</style>
