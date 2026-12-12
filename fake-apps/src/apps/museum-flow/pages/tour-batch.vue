<template>
  <MuseumFlowShell title="Tour Batches">
    <v-row dense>
      <v-col cols="12" lg="6">
        <v-card class="mf-surface" elevation="0" rounded="xl">
          <v-card-title class="mf-title">
            Batch List
            <span class="mf-sub">List + Detail Linkage (local mock)</span>
          </v-card-title>
          <v-card-text>
            <div class="filters">
              <v-text-field
                v-model="q"
                density="compact"
                hide-details
                label="Search Batch/Guide/Route"
                prepend-inner-icon="mdi-magnify"
                variant="outlined"
              />
              <v-select
                v-model="status"
                density="compact"
                hide-details
                :items="statusItems"
                label="Status"
                variant="outlined"
              />
            </div>

            <div class="list">
              <div
                v-for="t in filteredTours"
                :key="t.id"
                class="row"
                :class="{ active: store.selected.tourId === t.id }"
                data-testid="mf-tour-row"
                @click="store.selectTour(t.id)"
              >
                <div class="row-head">
                  <div class="left">
                    <div class="code mono">{{ t.code }}</div>
                    <div class="route">{{ t.routeName }}</div>
                  </div>
                  <StatusPill :tone="tourTone(t)">{{ t.status }}</StatusPill>
                </div>
                <div class="row-meta">
                  <span class="muted">{{ t.startAt }} - {{ t.endAt }}</span>
                  <span class="dot" />
                  <span class="muted">{{ t.guide }}</span>
                  <span class="dot" />
                  <span class="muted">People</span>
                  <span class="mono">{{ t.groupSize }}</span>
                </div>
                <div class="row-hint">
                  <v-icon class="mr-1" icon="mdi-information-outline" size="16" />
                  <span>{{ t.notes }}</span>
                </div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" lg="6">
        <v-card class="mf-surface" elevation="0" rounded="xl">
          <v-card-title class="mf-title">
            Batch Details
            <span class="mf-sub">{{ store.selectedTour?.code || '' }}</span>
          </v-card-title>
          <v-card-text>
            <div v-if="store.selectedTour" class="detail">
              <div class="detail-head">
                <div>
                  <div class="detail-route">{{ store.selectedTour.routeName }}</div>
                  <div class="detail-meta">
                    <span class="muted">{{ store.selectedTour.startAt }} - {{ store.selectedTour.endAt }}</span>
                    <span class="dot" />
                    <span class="muted">{{ store.selectedTour.guide }}</span>
                    <span class="dot" />
                    <span class="muted">Group Size</span>
                    <span class="mono">{{ store.selectedTour.groupSize }}</span>
                  </div>
                </div>
                <div class="detail-actions">
                  <StatusPill :tone="tourTone(store.selectedTour)">{{ store.selectedTour.status }}</StatusPill>
                  <v-btn color="primary" :loading="advancingStatus" variant="flat" data-testid="mf-advance-tour-btn" @click="handleAdvanceStatus">Advance Status</v-btn>
                </div>
              </div>

              <v-divider class="my-4" />

              <div class="block-title">Route Steps</div>
              <div class="steps">
                <div v-for="(s, i) in store.selectedTour.steps" :key="`${store.selectedTour.id}-${i}`" class="step">
                  <div class="time mono">{{ s.at }}</div>
                  <div class="node">
                    <div class="node-head">
                      <div class="label">{{ s.label }}</div>
                      <div v-if="zoneFor(s.zoneId)" class="zone">
                        <StatusPill :tone="toneForZone(zoneFor(s.zoneId))">
                          {{ zoneFor(s.zoneId).name }} · {{ zonePct(zoneFor(s.zoneId)) }}%
                        </StatusPill>
                      </div>
                    </div>
                    <div class="note muted">{{ s.note }}</div>
                  </div>
                </div>
              </div>

              <v-divider class="my-4" />

              <div class="block-title">On-site Reminders</div>
              <div class="tips">
                <div v-if="riskZones.length > 0" class="tip">
                  <v-icon class="mr-1" icon="mdi-alert" size="18" />
                  <span class="strong">Route involves high-occupancy zones:</span>
                  <span class="muted">{{ riskZones.map(z => z.name).join('、') }}</span>
                  <v-btn
                    class="ml-2"
                    color="warning"
                    size="small"
                    variant="tonal"
                    @click="router.push('/apps/museum-flow/capacity')"
                  >View Capacity</v-btn>
                </div>
                <div v-else class="empty">Current route has not hit any warning zones.</div>
              </div>
            </div>
            <div v-else class="empty">Please select a batch on the left to view details.</div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </MuseumFlowShell>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import MuseumFlowShell from '@/apps/museum-flow/components/MuseumFlowShell.vue'
  import StatusPill from '@/apps/museum-flow/components/StatusPill.vue'
  import { useMuseumFlowProStore } from '@/apps/museum-flow/stores/museumFlowPro'

  const store = useMuseumFlowProStore()
  const router = useRouter()

  const q = ref('')
  const status = ref('All')
  const statusItems = ['All', 'Pending', 'In Progress', 'Ended']
  const advancingStatus = ref(false)

  function tourTone (t) {
    if (t.status === 'In Progress') return 'warning'
    if (t.status === 'Ended') return 'ok'
    return 'info'
  }

  function zoneFor (zoneId) {
    return store.zonesById.get(zoneId) || null
  }

  function zonePct (z) {
    const cap = Number(z?.capacity) || 0
    const cur = Number(z?.current) || 0
    if (cap <= 0) return 0
    return Math.round((cur / cap) * 100)
  }

  function toneForZone (z) {
    const p = zonePct(z)
    if (p >= Number(z?.critPct || 100)) return 'critical'
    if (p >= Number(z?.warnPct || 100)) return 'warning'
    return 'ok'
  }

  const filteredTours = computed(() => {
    const needle = String(q.value || '').trim().toLowerCase()
    return (store.tours || [])
      .filter(t => (status.value === 'All' ? true : t.status === status.value))
      .filter(t => {
        if (!needle) return true
        return [t.code, t.routeName, t.guide].some(x => String(x || '').toLowerCase().includes(needle))
      })
      .sort((a, b) => String(a.startAt || '').localeCompare(String(b.startAt || '')))
  })

  function handleAdvanceStatus () {
    advancingStatus.value = true
    const result = store.advanceTourStatus(store.selectedTour.id)
    if (result === undefined) {
      store.toast('Batch not found or cannot advance', 'error')
    }
    setTimeout(() => {
      advancingStatus.value = false
    }, 400)
  }

  const riskZones = computed(() => {
    const t = store.selectedTour
    if (!t) return []
    const seen = new Set()
    const list = []
    for (const s of (t.steps || [])) {
      const z = zoneFor(s.zoneId)
      if (!z) continue
      if (seen.has(z.id)) continue
      seen.add(z.id)
      const tone = toneForZone(z)
      if (tone === 'warning' || tone === 'critical') {
        list.push(z)
      }
    }
    return list
  })

  onMounted(() => {
    store.bootstrap()
    store.viewTourBatch()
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

.filters {
  display: grid;
  grid-template-columns: 1fr 180px;
  gap: 10px;
  margin-bottom: 12px;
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
  align-items: flex-start;
  gap: 10px;
  margin-bottom: 8px;
}

.code {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.92);
}

.route {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.86);
  font-size: 13px;
  margin-top: 2px;
}

.row-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  font-size: 12px;
  color: rgba(17, 24, 39, 0.6);
  margin-bottom: 8px;
}

.row-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: rgba(17, 24, 39, 0.62);
}

.detail-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  border-radius: 16px;
  border: 1px solid rgba(17, 24, 39, 0.08);
  padding: 12px;
  background:
    radial-gradient(620px 160px at 14% 0%, rgba(30, 136, 229, 0.12), transparent 60%),
    linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(248, 250, 252, 0.86));
}

.detail-route {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.92);
  font-size: 14px;
  margin-bottom: 6px;
}

.detail-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  font-size: 12px;
  color: rgba(17, 24, 39, 0.6);
}

.detail-actions {
  display: flex;
  flex-direction: column;
  gap: 8px;
  align-items: flex-end;
}

.block-title {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.88);
  margin-bottom: 10px;
}

.steps {
  display: grid;
  gap: 10px;
}

.step {
  display: grid;
  grid-template-columns: 64px 1fr;
  gap: 10px;
  align-items: flex-start;
}

.time {
  font-size: 12px;
  color: rgba(17, 24, 39, 0.6);
  padding-top: 6px;
}

.node {
  border-radius: 14px;
  border: 1px solid rgba(17, 24, 39, 0.06);
  background: rgba(255, 255, 255, 0.72);
  padding: 10px;
}

.node-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: center;
}

.label {
  font-weight: 900;
  color: rgba(17, 24, 39, 0.88);
  font-size: 13px;
}

.note {
  font-size: 12px;
  margin-top: 6px;
}

.tips .tip {
  border-radius: 14px;
  border: 1px solid rgba(255, 143, 0, 0.28);
  background: rgba(255, 251, 235, 0.72);
  padding: 10px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
  font-size: 12px;
  color: rgba(17, 24, 39, 0.75);
}

.strong {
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
}

.empty {
  padding: 10px 2px;
  color: rgba(17, 24, 39, 0.56);
  font-size: 13px;
}

@media (max-width: 960px) {
  .filters {
    grid-template-columns: 1fr;
  }
  .step {
    grid-template-columns: 1fr;
  }
  .detail-actions {
    align-items: flex-start;
  }
}
</style>
