<template>
  <v-card class="summary-card" data-testid="lab-trace-sample-summary" elevation="0">
    <v-card-title class="d-flex align-center justify-space-between flex-wrap gap-2">
      <div>
        <div class="kicker">
          <span class="selected-badge">Selected</span>
          Sample Details
        </div>
        <div class="text-subtitle-1 font-weight-bold mt-1">{{ sample.code }}</div>
        <div class="text-body-2 text-medium-emphasis mt-1">{{ sample.patient }} · {{ sample.specimenType }}</div>
      </div>
      <div class="status">
        <span class="chip stage" :class="stageTone(sample.stage)">{{ sample.stage }}</span>
        <span v-if="sample.batchNo" class="chip meta">Batch {{ sample.batchNo }}</span>
        <span v-if="sample.qcStatus && sample.qcStatus !== 'Normal'" class="chip warn">{{ sample.qcStatus }}</span>
        <span v-if="sample.reviewStatus && sample.reviewStatus !== 'Pending Review'" class="chip warn">{{ sample.reviewStatus }}</span>
        <span v-if="sample.destructionStatus && sample.destructionStatus !== 'Not Applied'" class="chip danger">{{ sample.destructionStatus }}</span>
      </div>
    </v-card-title>

    <v-card-text class="pt-0">
      <div class="grid">
        <div class="kv">
          <span>Department</span>
          <strong>{{ sample.department }}</strong>
        </div>
        <div class="kv">
          <span>Priority</span>
          <strong>{{ sample.priority }}</strong>
        </div>
        <div class="kv">
          <span>Double Sign</span>
          <strong>{{ signerLine }}</strong>
        </div>
      </div>

      <p v-if="sample.note" class="note mb-0">
        {{ sample.note }}
      </p>
    </v-card-text>

    <v-card-actions class="px-4 pb-4 pt-0">
      <v-btn color="primary" size="small" variant="tonal" @click="go('/apps/lab-trace')">Nodes & Handoff</v-btn>
      <v-btn color="primary" size="small" variant="tonal" @click="go('/apps/lab-trace/batch')">Batch & QC</v-btn>
      <v-btn color="primary" size="small" variant="tonal" @click="go('/apps/lab-trace/review')">Anomaly Review</v-btn>
      <v-btn color="primary" size="small" variant="tonal" @click="go('/apps/lab-trace/destruction')">Destruction Closure</v-btn>
    </v-card-actions>
  </v-card>
</template>

<script setup>
  import { computed } from 'vue'
  import { useRouter } from 'vue-router'

  const props = defineProps({
    sample: {
      type: Object,
      required: true,
    },
  })

  const router = useRouter()

  const signerLine = computed(() => {
    const from = String(props.sample?.signedBy?.from || '').trim()
    const to = String(props.sample?.signedBy?.to || '').trim()
    if (!from && !to) return 'Not Registered'
    if (from && to) return `${from} → ${to}`
    return from || to
  })

  function stageTone (stage = '') {
    if (stage === 'Destruction') return 'danger'
    if (['Allocation', 'Detection', 'Review'].includes(stage)) return 'warning'
    return 'safe'
  }

  function go (path) {
    router.push(path)
  }
</script>

<style scoped>
.summary-card {
  border: 1px solid var(--lt-border);
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.86);
}

.kicker {
  color: var(--lt-safe);
  font-weight: 800;
  letter-spacing: 0.08em;
  font-size: 0.78rem;
  text-transform: uppercase;
}

.selected-badge {
  display: inline-block;
  background: var(--lt-safe);
  color: #fff;
  border-radius: 999px;
  padding: 2px 8px;
  font-size: 0.68rem;
  font-weight: 700;
  margin-right: 6px;
  vertical-align: middle;
  animation: pulse-badge 2s ease-in-out infinite;
}

@keyframes pulse-badge {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.7; }
}

.grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  margin-top: 6px;
}

.kv {
  border: 1px solid var(--lt-border);
  border-radius: 16px;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.9);
}

.kv span {
  display: block;
  color: var(--lt-muted);
  font-size: 0.82rem;
}

.kv strong {
  display: block;
  margin-top: 6px;
  color: var(--lt-ink);
}

.note {
  margin-top: 12px;
  color: color-mix(in srgb, var(--lt-ink) 78%, white);
  line-height: 1.55;
}

.status {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  justify-content: flex-end;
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

@media (max-width: 900px) {
  .grid {
    grid-template-columns: 1fr;
  }
}
</style>
