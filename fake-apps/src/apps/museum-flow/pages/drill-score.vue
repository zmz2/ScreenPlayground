<template>
  <MuseumFlowShell title="Drill Score">
    <v-row dense>
      <v-col cols="12" lg="5">
        <v-card class="mf-surface" elevation="0" rounded="xl">
          <v-card-title class="mf-title">
            Drill Records
            <span class="mf-sub">Score history and selection</span>
          </v-card-title>
          <v-card-text>
            <div class="list">
              <div
                v-for="d in store.drillSessions"
                :key="d.id"
                class="row"
                :class="{ active: store.selected.drillId === d.id }"
                data-testid="mf-drill-row"
                @click="store.selectDrill(d.id)"
              >
                <div class="row-head">
                  <div class="date mono">{{ d.date }}</div>
                  <StatusPill :tone="scoreTone(d.totalScore)">Total {{ d.totalScore }}</StatusPill>
                </div>
                <div class="scenario">{{ d.scenario }}</div>
                <div class="muted mt-2">{{ d.summary }}</div>
                <div class="mini">
                  <div class="mini-item">
                    <div class="k">Rectification</div>
                    <div class="v mono">{{ (d.rectifications || []).length }}</div>
                  </div>
                  <div class="mini-item">
                    <div class="k">Open</div>
                    <div class="v mono">{{ rectOpenCount(d) }}</div>
                  </div>
                </div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" lg="7">
        <v-card class="mf-surface" elevation="0" rounded="xl">
          <v-card-title class="mf-title">
            Scoring and Rectification
            <span class="mf-sub">{{ store.selectedDrill?.date || '' }}</span>
          </v-card-title>
          <v-card-text>
            <div v-if="store.selectedDrill" class="detail">
              <div class="scoreboard">
                <div class="ring">
                  <svg class="ring-svg" role="img" viewBox="0 0 120 120">
                    <circle class="bg" cx="60" cy="60" r="48" />
                    <circle
                      class="fg"
                      cx="60"
                      cy="60"
                      r="48"
                      :style="ringStyle(store.selectedDrill.totalScore)"
                    />
                  </svg>
                  <div class="ring-text">
                    <div class="big mono">{{ store.selectedDrill.totalScore }}</div>
                    <div class="muted">Total Score</div>
                  </div>
                </div>

                <div class="dims">
                  <div v-for="(v, k) in store.selectedDrill.dims" :key="k" class="dim">
                    <div class="dim-head">
                      <div class="k">{{ dimLabel(k) }}</div>
                      <div class="v mono">{{ v }}</div>
                    </div>
                    <v-progress-linear :color="v < 80 ? 'warning' : 'primary'" height="10" :model-value="v" rounded />
                  </div>
                </div>
              </div>

              <div class="summary">
                <div class="block-title">Review Summary</div>
                <div class="summary-box">{{ store.selectedDrill.summary }}</div>
              </div>

              <v-divider class="my-4" />

              <div class="rect-head">
                <div>
                  <div class="block-title">Rectification Items</div>
                  <div class="muted">
                    Open <span class="mono">{{ rectOpenCount(store.selectedDrill) }}</span>
                    <span class="dot" />
                    Pending Review <span class="mono">{{ rectCountBy(store.selectedDrill, 'Pending Review') }}</span>
                    <span class="dot" />
                    Completed <span class="mono">{{ rectCountBy(store.selectedDrill, 'Completed') }}</span>
                  </div>
                </div>
                <v-btn color="warning" :loading="submittingRect" variant="flat" data-testid="mf-add-rect-btn" @click="openAdd = true">Add Rectification</v-btn>
              </div>

              <div v-if="(store.selectedDrill.rectifications || []).length > 0" class="rects">
                <div v-for="r in store.selectedDrill.rectifications" :key="r.id" class="rect">
                  <div class="rect-left">
                    <StatusPill :tone="r.severity === 'warning' ? 'warning' : 'info'">
                      {{ r.severity === 'warning' ? 'Attention' : 'Normal' }}
                    </StatusPill>
                    <div>
                      <div class="rect-title">{{ r.title }}</div>
                      <div class="rect-meta">
                        <span class="muted">{{ r.owner }}</span>
                        <span v-if="r.dueAt" class="muted">
                          <span class="dot" />
                          Due <span class="mono">{{ r.dueAt }}</span>
                        </span>
                      </div>
                      <div v-if="r.note" class="muted mt-1">{{ r.note }}</div>
                    </div>
                  </div>
                  <div class="rect-right">
                    <StatusPill :tone="rectTone(r.status)">{{ r.status }}</StatusPill>
                    <v-btn
                      color="primary"
                      :loading="advancingRectId === r.id"
                      size="small"
                      variant="tonal"
                      data-testid="mf-advance-rect-btn"
                      @click="handleAdvanceRect(r.id)"
                    >
                      Advance
                    </v-btn>
                  </div>
                </div>
              </div>
              <div v-else class="empty">No rectification items for this drill.</div>
            </div>
            <div v-else class="empty">Please select a drill record to view scoring and rectification.</div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-dialog v-model="openAdd" max-width="560">
      <v-card rounded="xl">
        <v-card-title class="dlg-title">Add Rectification Item</v-card-title>
        <v-card-text>
          <div class="dlg-meta muted mb-3">Drill: {{ store.selectedDrill?.date }} · {{ store.selectedDrill?.scenario }}</div>
          <v-text-field v-model="draftTitle" density="comfortable" label="Rectification Title" variant="outlined" data-testid="mf-rect-title" />
          <v-text-field v-model="draftOwner" density="comfortable" label="Owner" variant="outlined" data-testid="mf-rect-owner" />
          <v-select
            v-model="draftSeverity"
            density="comfortable"
            :items="severityItems"
            label="Severity"
            variant="outlined"
            data-testid="mf-rect-severity"
          />
          <v-text-field v-model="draftDue" density="comfortable" label="Due Date (e.g. 2026-04-09)" variant="outlined" data-testid="mf-rect-due" />
        </v-card-text>
        <v-card-actions class="px-4 pb-4">
          <v-spacer />
          <v-btn variant="text" @click="openAdd = false">Cancel</v-btn>
          <v-btn color="warning" variant="flat" data-testid="mf-rect-submit" @click="submitRect()">Add</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
  </MuseumFlowShell>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import MuseumFlowShell from '@/apps/museum-flow/components/MuseumFlowShell.vue'
  import StatusPill from '@/apps/museum-flow/components/StatusPill.vue'
  import { useMuseumFlowProStore } from '@/apps/museum-flow/stores/museumFlowPro'

  const store = useMuseumFlowProStore()

  const openAdd = ref(false)
  const draftTitle = ref('')
  const draftOwner = ref('')
  const draftSeverity = ref('warning')
  const severityItems = ['info', 'warning', 'critical']
  const draftDue = ref('')
  const submittingRect = ref(false)
  const advancingRectId = ref(null)

  function scoreTone (score) {
    const s = Number(score) || 0
    if (s < 75) return 'critical'
    if (s < 85) return 'warning'
    return 'ok'
  }

  function rectTone (status) {
    if (status === 'Completed') return 'ok'
    if (status === 'Pending Review') return 'warning'
    if (status === 'In Progress') return 'warning'
    return 'info'
  }

  function rectOpenCount (drill) {
    return (drill?.rectifications || []).filter(r => r.status !== 'Completed').length
  }

  function rectCountBy (drill, status) {
    return (drill?.rectifications || []).filter(r => r.status === status).length
  }

  function dimLabel (k) {
    if (k === 'response') return 'Response'
    if (k === 'coordination') return 'Coordination'
    if (k === 'safety') return 'Safety'
    if (k === 'comms') return 'Communication'
    return k
  }

  function ringStyle (score) {
    const s = Math.max(0, Math.min(100, Number(score) || 0))
    const r = 48
    const c = 2 * Math.PI * r
    const dash = (s / 100) * c
    return {
      strokeDasharray: `${dash} ${c - dash}`,
    }
  }

  function submitRect () {
    if (!store.selectedDrill) return
    submittingRect.value = true
    const result = store.addRectification({
      drillId: store.selectedDrill.id,
      title: draftTitle.value,
      owner: draftOwner.value,
      severity: draftSeverity.value,
      dueAt: draftDue.value,
    })
    if (result === undefined) {
      store.toast('Drill not found', 'error')
      submittingRect.value = false
      return
    }
    draftTitle.value = ''
    draftOwner.value = ''
    draftSeverity.value = 'warning'
    draftDue.value = ''
    openAdd.value = false
    setTimeout(() => {
      submittingRect.value = false
    }, 400)
  }

  function handleAdvanceRect (rectId) {
    advancingRectId.value = rectId
    const result = store.advanceRectification({ drillId: store.selectedDrill.id, rectId })
    if (result === undefined) {
      store.toast('Rectification item not found', 'error')
    }
    setTimeout(() => {
      advancingRectId.value = null
    }, 400)
  }

  onMounted(() => {
    store.bootstrap()
    store.viewDrillScore()
  })
</script>

<style scoped>
.mf-surface {
  border: 1px solid rgba(17, 24, 39, 0.1);
  background: rgba(255, 255, 255, 0.86);
}

.mf-title {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.92);
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.mf-sub {
  font-size: 12px;
  font-weight: 600;
  color: rgba(17, 24, 39, 0.55);
}

.list {
  display: grid;
  gap: 10px;
}

.row {
  border-radius: 16px;
  border: 1px solid rgba(17, 24, 39, 0.08);
  padding: 12px;
  background:
    radial-gradient(520px 140px at 14% 0%, rgba(30, 136, 229, 0.12), transparent 65%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(248, 250, 252, 0.86));
  cursor: pointer;
  transition: transform 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
  position: relative;
}

.row::before {
  content: '';
  position: absolute;
  left: 0;
  top: 12px;
  bottom: 12px;
  width: 0;
  background: linear-gradient(180deg, rgba(30, 136, 229, 0.5), rgba(0, 184, 255, 0.5));
  border-radius: 0 4px 4px 0;
  transition: width 120ms ease;
}

.row:hover {
  transform: translateY(-1px);
  border-color: rgba(30, 136, 229, 0.22);
}

.row:hover::before {
  width: 4px;
}

.row.active {
  border-color: rgba(30, 136, 229, 0.48);
  box-shadow: 0 16px 30px rgba(2, 6, 23, 0.1);
  background:
    radial-gradient(520px 140px at 14% 0%, rgba(30, 136, 229, 0.18), transparent 65%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.95), rgba(248, 250, 252, 0.9));
}

.row.active::before {
  width: 5px;
}

.row-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: center;
  margin-bottom: 8px;
}

.scenario {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.9);
  font-size: 13px;
  line-height: 1.25;
}

.mini {
  margin-top: 10px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.mini-item {
  border-radius: 14px;
  border: 1px solid rgba(17, 24, 39, 0.06);
  background: rgba(255, 255, 255, 0.72);
  padding: 10px;
}

.mini-item .k {
  font-size: 12px;
  color: rgba(17, 24, 39, 0.56);
  margin-bottom: 6px;
}

.mini-item .v {
  font-size: 18px;
  font-weight: 900;
  color: rgba(17, 24, 39, 0.92);
  line-height: 1;
}

.scoreboard {
  border-radius: 16px;
  border: 1px solid rgba(17, 24, 39, 0.08);
  padding: 12px;
  background:
    radial-gradient(620px 160px at 14% 0%, rgba(30, 136, 229, 0.12), transparent 60%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(248, 250, 252, 0.86));
  display: grid;
  grid-template-columns: 160px 1fr;
  gap: 14px;
  align-items: center;
}

.ring {
  position: relative;
  width: 140px;
  height: 140px;
  margin: 0 auto;
}

.ring-svg {
  width: 140px;
  height: 140px;
  transform: rotate(-90deg);
}

.bg {
  fill: none;
  stroke: rgba(30, 136, 229, 0.12);
  stroke-width: 12;
}

.fg {
  fill: none;
  stroke: rgba(30, 136, 229, 0.95);
  stroke-width: 12;
  stroke-linecap: round;
}

.ring-text {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  text-align: center;
}

.big {
  font-size: 30px;
  font-weight: 900;
  color: rgba(17, 24, 39, 0.94);
  line-height: 1;
}

.dims {
  display: grid;
  gap: 10px;
}

.dim-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
}

.dim .k {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.84);
  font-size: 12px;
}

.dim .v {
  font-size: 12px;
  color: rgba(17, 24, 39, 0.7);
}

.summary .summary-box {
  border-radius: 16px;
  border: 1px solid rgba(17, 24, 39, 0.08);
  background: rgba(255, 255, 255, 0.74);
  padding: 12px;
  color: rgba(17, 24, 39, 0.84);
  font-size: 13px;
  line-height: 1.55;
}

.rect-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  margin-bottom: 10px;
}

.block-title {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.88);
  margin-bottom: 4px;
}

.rects {
  display: grid;
  gap: 10px;
}

.rect {
  border-radius: 16px;
  border: 1px solid rgba(17, 24, 39, 0.08);
  background: rgba(255, 255, 255, 0.74);
  padding: 12px;
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
}

.rect-left {
  display: flex;
  gap: 10px;
  align-items: flex-start;
}

.rect-title {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.9);
  font-size: 13px;
  line-height: 1.25;
}

.rect-meta {
  margin-top: 6px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  font-size: 12px;
  color: rgba(17, 24, 39, 0.6);
}

.rect-right {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-end;
}

.dlg-title {
  font-weight: 900;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}

.muted {
  color: rgba(17, 24, 39, 0.56);
}

.dot {
  width: 4px;
  height: 4px;
  border-radius: 99px;
  background: rgba(17, 24, 39, 0.28);
  display: inline-block;
  margin: 0 8px;
}

.empty {
  padding: 10px 2px;
  color: rgba(17, 24, 39, 0.56);
  font-size: 13px;
}

@media (max-width: 960px) {
  .scoreboard {
    grid-template-columns: 1fr;
  }
  .rect {
    flex-direction: column;
    align-items: stretch;
  }
  .rect-right {
    align-items: flex-start;
  }
}
</style>
