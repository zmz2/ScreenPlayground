<template>
  <UtilityOutageShell title="Overview">
    <v-row class="mt-2" dense>
      <v-col cols="12" md="3">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Work Order Queue
            <span class="sub">See closed-loop status at a glance</span>
          </v-card-title>
          <v-card-text>
            <div class="queue">
              <div v-for="st in store.statusFlow" :key="st" class="queue-block">
                <div class="queue-head">
                  <UoStatusPill :status="st" />
                  <span class="cnt">{{ (store.ticketsByStatus[st] || []).length }}</span>
                </div>
                <div class="queue-list">
                  <button
                    v-for="t in (store.ticketsByStatus[st] || []).slice(0, 4)"
                    :key="t.id"
                    class="ticket"
                    :class="{ active: t.id === store.selectedTicketId }"
                    type="button"
                    @click="store.selectTicket(t.id)"
                  >
                    <div class="t-top">
                      <span class="mono">{{ t.id }}</span>
                      <span class="sev" :class="`sev-${t.severity}`">{{ t.severity }}</span>
                    </div>
                    <div class="t-title">{{ t.title }}</div>
                    <div class="t-meta">
                      <span class="muted">{{ t.location }}</span>
                      <span aria-hidden="true" class="dot" />
                      <span class="muted">{{ t.updatedAt }}</span>
                    </div>
                  </button>
                  <div v-if="(store.ticketsByStatus[st] || []).length === 0" class="empty">No</div>
                </div>
              </div>
            </div>

            <v-divider class="my-4" />

            <div class="quick">
              <div class="label">Quick Actions</div>
              <div class="btns">
                <v-btn
                  class="uo-btn"
                  :disabled="!store.selectedTicket || advancing"
                  :loading="advancing"
                  size="small"
                  variant="tonal"
                  @click="handleAdvance"
                >
                  <v-icon icon="mdi-fast-forward-outline" start />
                  Advance Status
                </v-btn>
                <v-btn
                  class="uo-btn"
                  size="small"
                  :to="`/apps/utility-outage/fault-tickets`"
                  variant="tonal"
                >
                  <v-icon icon="mdi-plus-circle-outline" start />
                  New/Edit
                </v-btn>
              </div>
              <div class="hint">Recommended flow: To Dispatch -> Dispatched -> Repair in Progress -> Awaiting Restoration -> Closed.</div>
            </div>

            <div v-if="selectedContext" class="selected-context">
              <div class="ctx-label">Current Work Order</div>
              <div class="ctx-value">{{ selectedContext.title }}</div>
              <div class="ctx-meta">
                <span class="ctx-badge">ID {{ selectedContext.id }}</span>
                <span class="ctx-badge">Next {{ selectedContext.nextStatus }}</span>
                <span class="ctx-badge">Dispatch {{ selectedContext.dispatchCount }} orders</span>
                <span class="ctx-badge">Impact {{ selectedContext.impactedCount }} targets</span>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Impact Statistics
            <span class="sub">Calculated based on associated assets</span>
          </v-card-title>
          <v-card-text>
            <div class="stats">
              <div class="metric">
                <div class="k">Impact Targets</div>
                <div class="v">{{ store.impactedStatsForSelected.count }}</div>
                <div class="h">Statistics by associated assets</div>
              </div>
              <div class="metric">
                <div class="k">Estimated Load</div>
                <div class="v">{{ Math.round(store.impactedStatsForSelected.loadKw) }}kW</div>
                <div class="h">Real-time calculation result</div>
              </div>
              <div class="metric">
                <div class="k">Critical Equipment</div>
                <div class="v critical">{{ store.impactedStatsForSelected.byPriority['Critical'] || 0 }}</div>
                <div class="h">Priority protection needed</div>
              </div>
            </div>
            <div class="chips">
              <v-chip
                v-for="(n, k) in store.impactedStatsForSelected.byPriority"
                :key="k"
                class="chip"
                size="small"
                variant="tonal"
              >
                {{ k }} {{ n }}
              </v-chip>
              <v-chip
                v-for="(n, k) in store.impactedStatsForSelected.byType"
                :key="`t-${k}`"
                class="chip"
                size="small"
                variant="tonal"
              >
                {{ k }} {{ n }}
              </v-chip>
            </div>
            <div class="cta">
              <v-btn class="uo-btn" size="small" :to="`/apps/utility-outage/impact-area`" variant="tonal">
                <v-icon icon="mdi-tree-outline" start />
                Go to Associate Impact Assets
              </v-btn>
              <v-btn class="uo-btn" size="small" :to="`/apps/utility-outage/dispatch`" variant="tonal">
                <v-icon icon="mdi-truck-fast-outline" start />
                Go to Dispatch
              </v-btn>
              <v-btn class="uo-btn" size="small" :to="`/apps/utility-outage/broadcast`" variant="tonal">
                <v-icon icon="mdi-bullhorn-outline" start />
                Go to Broadcast Push
              </v-btn>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Action Records
            <span class="sub">Last 12 entries</span>
          </v-card-title>
          <v-card-text>
            <div v-if="store.actionFeed.length > 0" class="feed">
              <div v-for="it in store.actionFeed" :key="it.id" class="feed-item">
                <div class="feed-top">
                  <div class="feed-title">{{ it.title }}</div>
                  <div class="feed-time">{{ it.time }}</div>
                </div>
                <div class="feed-detail">{{ it.detail }}</div>
              </div>
            </div>
            <div v-else class="empty">No operation records yet.</div>
          </v-card-text>
        </v-card>

        <v-card class="uo-card mt-2" rounded="xl">
          <v-card-title class="uo-title">
            Duty Tips
            <span class="sub">High-contrast three-column style</span>
          </v-card-title>
          <v-card-text>
            <div class="tips">
              <div class="tip">Priority protection: Hospital / IDC / Pumping station etc. critical loads.</div>
              <div class="tip">Broadcast recommendations: Initial Report -> Progress Update -> Restoration Confirm.</div>
              <div class="tip">Closure conditions: Restoration Confirm form + Evidence + Checklist.</div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </UtilityOutageShell>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import UoStatusPill from '@/apps/utility-outage/components/UoStatusPill.vue'
  import UtilityOutageShell from '@/apps/utility-outage/components/UtilityOutageShell.vue'
  import { useUtilityOutageStore } from '@/apps/utility-outage/stores/utilityOutage'

  const store = useUtilityOutageStore()
  store.bootstrap()

  const advancing = ref(false)

  function debounce (fn, delay = 600) {
    let timer = null
    return (...args) => {
      if (timer) return
      fn(...args)
      timer = setTimeout(() => {
        timer = null
      }, delay)
    }
  }

  const handleAdvance = debounce(() => {
    if (advancing.value) return
    advancing.value = true
    store.advanceSelectedTicket()
    setTimeout(() => {
      advancing.value = false
    }, 400)
  })

  const selectedContext = computed(() => {
    const t = store.selectedTicket
    if (!t) return null
    return {
      id: t.id,
      title: t.title,
      status: t.status,
      severity: t.severity,
      nextStatus: store.nextStatusForSelected,
      dispatchCount: store.dispatchOrdersForSelected.length,
      impactedCount: store.impactedStatsForSelected.count,
    }
  })
</script>

<style scoped>
.uo-card {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(8, 12, 22, 0.66);
  backdrop-filter: blur(10px);
}

.uo-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-weight: 950;
  letter-spacing: -0.02em;
}

.sub {
  color: #a0b8d0;
  font-weight: 650;
  font-size: 0.85rem;
}

.queue {
  display: grid;
  gap: 12px;
}

.queue-block {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  background: rgba(10, 18, 33, 0.45);
  padding: 10px;
}

.queue-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.cnt {
  font-weight: 950;
  color: #d8e8f5;
}

.queue-list {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.ticket {
  text-align: left;
  width: 100%;
  border-radius: 14px;
  padding: 12px 12px;
  border: 1px solid rgba(255, 255, 255, 0.10);
  background: rgba(6, 10, 18, 0.55);
  transition: transform 120ms ease, border-color 120ms ease;
  min-height: 72px;
  cursor: pointer;
  font-size: 0.95rem;
}

.ticket:hover {
  transform: translateY(-1px);
  border-color: rgba(30, 227, 255, 0.22);
}

.ticket.active {
  border-color: rgba(30, 227, 255, 0.75);
  box-shadow: 0 0 0 3px rgba(30, 227, 255, 0.2) inset, 0 0 20px rgba(30, 227, 255, 0.18);
  background: rgba(30, 227, 255, 0.10);
}

.t-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  font-weight: 850;
}

.sev {
  font-size: 0.78rem;
  font-weight: 850;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  color: #d8e8f5;
}

.sev-Major { border-color: rgba(255, 115, 89, 0.35); background: rgba(255, 115, 89, 0.12); }
.sev-Significant { border-color: rgba(255, 210, 74, 0.34); background: rgba(255, 210, 74, 0.10); }
.sev-Normal { border-color: rgba(110, 231, 183, 0.28); background: rgba(110, 231, 183, 0.10); }

.t-title {
  margin-top: 6px;
  font-weight: 850;
  font-size: 0.95rem;
  letter-spacing: -0.01em;
}

.t-meta {
  margin-top: 6px;
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  font-size: 0.88rem;
  color: #a0b8d0;
}

.muted { color: #a0b8d0; }
.dot {
  width: 4px;
  height: 4px;
  border-radius: 999px;
  background: rgba(226, 232, 240, 0.45);
}

.empty {
  color: #8a9fb5;
  font-size: 0.82rem;
  padding: 8px 0 2px;
}

.quick .label {
  font-weight: 900;
}

.btns {
  margin-top: 10px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.uo-btn {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.52);
  font-weight: 850;
  min-height: 44px;
  min-width: 80px;
  font-size: 0.9rem;
}

.hint {
  margin-top: 8px;
  color: #a0b8d0;
  font-size: 0.82rem;
  font-weight: 650;
}

.stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 10px;
}

.metric {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  background: rgba(10, 18, 33, 0.45);
  padding: 12px;
}

.metric .k {
  color: #a0b8d0;
  font-weight: 750;
  font-size: 0.82rem;
}

.metric .v {
  margin-top: 6px;
  font-weight: 950;
  font-size: 1.3rem;
  letter-spacing: -0.02em;
}

.metric .v.critical {
  color: rgba(255, 115, 89, 0.9);
}

.metric .h {
  margin-top: 6px;
  color: #8a9fb5;
  font-size: 0.78rem;
  font-weight: 650;
}

.chips {
  margin-top: 12px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.chip {
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.cta {
  margin-top: 14px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.feed {
  display: grid;
  gap: 10px;
}

.feed-item {
  border-radius: 16px;
  padding: 10px 12px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.45);
}

.feed-top {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: baseline;
}

.feed-title {
  font-weight: 900;
}

.feed-time {
  color: #8a9fb5;
  font-size: 0.78rem;
  font-weight: 650;
}

.feed-detail {
  margin-top: 6px;
  color: #a0b8d0;
  font-size: 0.86rem;
  font-weight: 650;
  line-height: 1.45;
}

.tips {
  display: grid;
  gap: 10px;
}

.tip {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  padding: 10px 12px;
  background: linear-gradient(180deg, rgba(30, 227, 255, 0.08), rgba(10, 18, 33, 0.4));
  font-weight: 700;
  color: #d8e8f5;
}

.selected-context {
  border: 1px solid rgba(30, 227, 255, 0.3);
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(30, 227, 255, 0.08), rgba(10, 18, 33, 0.5));
  padding: 10px 14px;
  margin-top: 4px;
}

.ctx-label {
  font-size: 0.72rem;
  font-weight: 700;
  color: rgba(30, 227, 255, 0.8);
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.ctx-value {
  font-weight: 900;
  font-size: 0.95rem;
  color: rgba(240, 248, 255, 0.95);
  margin-top: 2px;
}

.ctx-meta {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-top: 6px;
}

.ctx-badge {
  font-size: 0.76rem;
  font-weight: 800;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.5);
  color: #d8e8f5;
}

@media (max-width: 960px) {
  .stats {
    grid-template-columns: 1fr;
  }
}
</style>
