<template>
  <MuseumFlowShell title="Passenger Capacity">
    <v-row dense>
      <v-col cols="12" lg="7">
        <v-card class="mf-surface" elevation="0" rounded="xl">
          <v-card-title class="mf-title">
            Zone Capacity Thresholds
            <span class="mf-sub">Alerts and trend entry</span>
          </v-card-title>
          <v-card-text>
            <div class="zone-list">
              <div
                v-for="z in store.zones"
                :key="z.id"
                class="zone"
                :class="{ active: store.selected.zoneId === z.id }"
                data-testid="mf-zone-card"
                @click="store.selectZone(z.id)"
              >
                <div class="zone-head">
                  <div class="name">{{ z.name }}</div>
                  <StatusPill :tone="toneForZone(z)">
                    {{ pillLabel(z) }}
                  </StatusPill>
                </div>
                <div class="zone-meta">
                  <span class="mono">{{ z.current }}</span>
                  <span class="muted">/</span>
                  <span class="mono">{{ z.capacity }}</span>
                  <span class="muted">·</span>
                  <span class="muted">Warning {{ z.warnPct }}%</span>
                  <span class="muted">·</span>
                  <span class="muted">Critical {{ z.critPct }}%</span>
                  <span class="muted">·</span>
                  <span class="mono">{{ pct(z) }}%</span>
                </div>
                <v-progress-linear
                  :color="barColor(z)"
                  height="10"
                  :model-value="pct(z)"
                  rounded
                />
              </div>
            </div>

            <v-divider class="my-4" />

            <div class="alerts">
              <div class="alerts-title">Current Alerts</div>
              <div v-if="store.zoneAlerts.length > 0" class="alerts-list">
                <div v-for="(a, idx) in store.zoneAlerts.slice(0, 6)" :key="a.zoneId + '-' + idx" class="alert">
                  <StatusPill :tone="a.tone">{{ a.tone === 'critical' ? 'Critical' : 'Warning' }}</StatusPill>
                  <div class="alert-text">
                    <div class="strong">{{ a.name }}</div>
                    <div class="muted">{{ a.pct }}% Occupied</div>
                  </div>
                  <v-btn size="small" variant="tonal" @click.stop="store.selectZone(a.zoneId)">Locate</v-btn>
                </div>
              </div>
              <div v-else class="empty">No zones currently exceeding threshold.</div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" lg="5">
        <v-card class="mf-surface" elevation="0" rounded="xl">
          <v-card-title class="mf-title">
            Trends and Threshold Adjustment
            <span class="mf-sub">{{ store.selectedZone?.name || 'Not selected' }}</span>
          </v-card-title>
          <v-card-text>
            <div v-if="store.selectedZone" class="detail">
              <div class="gauge">
                <div class="gauge-left">
                  <div class="big">{{ pct(store.selectedZone) }}%</div>
                  <div class="muted">
                    Current
                    <span class="mono">{{ store.selectedZone.current }}</span>
                    /
                    <span class="mono">{{ store.selectedZone.capacity }}</span>
                  </div>
                </div>
                <div class="gauge-right">
                  <StatusPill :tone="toneForZone(store.selectedZone)">
                    {{ pillLabel(store.selectedZone) }}
                  </StatusPill>
                  <div class="th">
                    <span class="muted">Warning</span>
                    <span class="mono">{{ store.selectedZone.warnPct }}%</span>
                    <span class="muted">·</span>
                    <span class="muted">Critical</span>
                    <span class="mono">{{ store.selectedZone.critPct }}%</span>
                  </div>
                </div>
              </div>

              <SparkLine
                class="mt-3"
                :height="86"
                :points="store.selectedZone.trend"
                :stroke="toneForZone(store.selectedZone) === 'warning' || toneForZone(store.selectedZone) === 'critical' ? 'var(--mf-warn)' : 'var(--mf-blue)'"
              />
              <div class="chart-hint muted">Trend is based on the last 24 sampling points (local mock), used to observe changes before and after threshold.</div>

              <v-divider class="my-4" />

              <div class="sliders">
                <div class="slider-row">
                  <div class="slider-label">Warning Threshold</div>
                  <div class="slider-value mono">{{ warnDraft }}%</div>
                </div>
                <v-slider
                  v-model="warnDraft"
                  color="primary"
                  max="95"
                  min="50"
                  step="1"
                  thumb-label="always"
                />
                <div class="slider-row mt-2">
                  <div class="slider-label">Critical Threshold</div>
                  <div class="slider-value mono">{{ critDraft }}%</div>
                </div>
                <v-slider
                  v-model="critDraft"
                  color="warning"
                  max="99"
                  :min="warnDraft + 1"
                  step="1"
                  thumb-label="always"
                />
                <div class="slider-actions">
                  <v-btn color="primary" :loading="applying" variant="flat" data-testid="mf-apply-thresholds-btn" @click="applyThresholds()">Apply Thresholds</v-btn>
                  <v-btn variant="tonal" @click="resetDraft()">Reset Draft</v-btn>
                </div>
              </div>

              <v-divider class="my-4" />

              <div class="sim">
                <div class="sim-title">Simulate Passenger Flow</div>
                <div class="sim-actions">
                  <v-btn variant="tonal" data-testid="mf-bump-zone-btn" @click="handleBump(-60)">-60</v-btn>
                  <v-btn color="warning" variant="tonal" @click="handleBump(60)">+60</v-btn>
                  <v-btn color="primary" variant="tonal" @click="handleBump(120)">+120</v-btn>
                </div>
                <div class="muted mt-2">Used to demonstrate threshold alerts and trend linkage, does not affect other apps.</div>
              </div>
            </div>
            <div v-else class="empty">Please select a zone to view trends and thresholds.</div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </MuseumFlowShell>
</template>

<script setup>
  import { onMounted, ref, watch } from 'vue'
  import MuseumFlowShell from '@/apps/museum-flow/components/MuseumFlowShell.vue'
  import SparkLine from '@/apps/museum-flow/components/SparkLine.vue'
  import StatusPill from '@/apps/museum-flow/components/StatusPill.vue'
  import { useMuseumFlowProStore } from '@/apps/museum-flow/stores/museumFlowPro'

  const store = useMuseumFlowProStore()

  const warnDraft = ref(80)
  const critDraft = ref(92)
  let applyTimer = null
  const applying = ref(false)

  function pct (z) {
    const cap = Number(z?.capacity) || 0
    const cur = Number(z?.current) || 0
    if (cap <= 0) return 0
    return Math.round((cur / cap) * 100)
  }

  function toneForZone (z) {
    const p = pct(z)
    if (p >= Number(z?.critPct || 100)) return 'critical'
    if (p >= Number(z?.warnPct || 100)) return 'warning'
    return 'ok'
  }

  function barColor (z) {
    const t = toneForZone(z)
    if (t === 'critical') return 'error'
    if (t === 'warning') return 'warning'
    return 'primary'
  }

  function pillLabel (z) {
    const t = toneForZone(z)
    if (t === 'critical') return 'Critical'
    if (t === 'warning') return 'Warning'
    return 'Safe'
  }

  function resetDraft () {
    if (!store.selectedZone) return
    warnDraft.value = Number(store.selectedZone.warnPct) || 80
    critDraft.value = Number(store.selectedZone.critPct) || 92
  }

  function applyThresholds () {
    if (!store.selectedZone) return
    if (applyTimer) return
    applying.value = true
    applyTimer = setTimeout(() => {
      applyTimer = null
      applying.value = false
    }, 800)
    const result = store.updateZoneThreshold(
      store.selectedZone.id,
      warnDraft.value,
      critDraft.value,
    )
    if (result === undefined) {
      store.toast('Zone not found', 'error')
      applying.value = false
      return
    }
    store.toast('Thresholds applied (local mock)', 'info')
  }

  function handleBump (delta) {
    const result = store.bumpZoneCurrent({ zoneId: store.selectedZone.id, delta })
    if (result === undefined) {
      store.toast('Zone not found', 'error')
    }
  }

  watch(
    () => store.selectedZone?.id,
    () => resetDraft(),
  )

  onMounted(() => {
    store.bootstrap()
    store.viewCapacity()
  })
</script>

<style scoped>
.mf-surface {
  border: 1px solid rgba(42, 109, 255, 0.12);
  background: rgba(22, 33, 62, 0.72);
  backdrop-filter: blur(12px);
}

.mf-title {
  font-weight: 900;
  color: rgba(224, 231, 255, 0.95);
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.mf-sub {
  font-size: 12px;
  font-weight: 600;
  color: rgba(176, 190, 218, 0.55);
}

.zone-list {
  display: grid;
  gap: 10px;
}

.zone {
  border-radius: 16px;
  border: 1px solid rgba(42, 109, 255, 0.1);
  padding: 12px;
  background: linear-gradient(135deg, rgba(26, 42, 78, 0.75), rgba(22, 33, 62, 0.85));
  backdrop-filter: blur(8px);
  cursor: pointer;
  transition: transform 120ms ease, border-color 120ms ease, box-shadow 120ms ease;
  position: relative;
}

.zone::before {
  content: '';
  position: absolute;
  left: 0;
  top: 12px;
  bottom: 12px;
  width: 0;
  background: linear-gradient(180deg, var(--mf-pro-blue, #2A6DFF), #00B8FF);
  border-radius: 0 4px 4px 0;
  transition: width 120ms ease;
}

.zone:hover {
  transform: translateY(-1px);
  border-color: rgba(42, 109, 255, 0.28);
}

.zone:hover::before {
  width: 4px;
}

.zone.active {
  border-color: rgba(42, 109, 255, 0.55);
  box-shadow: 0 16px 30px rgba(0, 0, 0, 0.3);
}

.zone.active::before {
  width: 5px;
}

.zone-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 8px;
}

.name {
  font-weight: 900;
  color: rgba(224, 231, 255, 0.92);
}

.zone-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  font-size: 12px;
  color: rgba(176, 190, 218, 0.6);
  margin-bottom: 8px;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}

.muted {
  color: rgba(176, 190, 218, 0.55);
}

.alerts-title {
  font-weight: 900;
  color: rgba(224, 231, 255, 0.9);
  margin-bottom: 10px;
}

.alerts-list {
  display: grid;
  gap: 10px;
}

.alert {
  border-radius: 14px;
  border: 1px solid rgba(42, 109, 255, 0.08);
  background: rgba(22, 33, 62, 0.6);
  padding: 10px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  gap: 10px;
  align-items: center;
}

.alert-text .strong {
  font-weight: 900;
  color: rgba(224, 231, 255, 0.9);
  font-size: 12px;
}

.alert-text .muted {
  font-size: 12px;
}

.detail .gauge {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  border-radius: 16px;
  padding: 12px;
  border: 1px solid rgba(42, 109, 255, 0.1);
  background: linear-gradient(135deg, rgba(26, 42, 78, 0.8), rgba(22, 33, 62, 0.9));
}

.big {
  font-size: 34px;
  font-weight: 900;
  color: rgba(224, 231, 255, 0.95);
  line-height: 1;
}

.th {
  margin-top: 8px;
  font-size: 12px;
  color: rgba(176, 190, 218, 0.55);
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.chart-hint {
  margin-top: 8px;
  font-size: 12px;
}

.sliders .slider-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
}

.slider-label {
  font-weight: 900;
  color: rgba(224, 231, 255, 0.85);
}

.slider-actions {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.sim-title {
  font-weight: 900;
  color: rgba(224, 231, 255, 0.9);
  margin-bottom: 10px;
}

.sim-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.empty {
  padding: 10px 2px;
  color: rgba(176, 190, 218, 0.55);
  font-size: 13px;
}
</style>
