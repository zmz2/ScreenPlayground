<template>
  <UtilityOutageShell title="Broadcast Push">
    <!-- First-time guide (non-modal) -->
    <div v-if="showGuide" class="uo-guide-strip">
      <div class="guide-strip-inner">
        <span class="guide-strip-icon">&#128227;</span>
        <div class="guide-strip-content">
          <strong>Broadcast Push: Select Template → Fill Placeholders → Preview & Confirm → Send</strong>
          <small>Current Step: {{ currentGuideStep }} | Placeholders: {area} area, {etaArrive} time, {hotline} phone</small>
        </div>
        <button class="guide-strip-btn" type="button" @click="dismissGuide">Collapse</button>
      </div>
    </div>

    <v-row class="mt-2" dense>
      <v-col cols="12" md="3">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Template Library
            <span class="sub">Supports placeholders</span>
          </v-card-title>
          <v-card-text>
            <div class="tmpl-list">
              <button
                v-for="t in store.broadcastTemplates"
                :key="t.id"
                class="tmpl"
                :class="{ active: t.id === store.broadcastDraft.templateId }"
                type="button"
                @click="selectTemplate(t.id)"
              >
                <div class="top">
                  <div class="nm">{{ t.name }}</div>
                  <div class="mono muted">{{ t.id }}</div>
                </div>
                <div class="chips">
                  <span v-for="c in t.channels" :key="c" class="chip">{{ c }}</span>
                </div>
                <div v-if="t.id === store.broadcastDraft.templateId" class="selected-badge">Selected</div>
              </button>
            </div>

            <v-divider class="my-4" />

            <div class="hint">
              Common Placeholders: <span class="mono">{org}</span> <span class="mono">{area}</span> <span class="mono">{ticketId}</span>
              <span class="mono">{etaArrive}</span> <span class="mono">{etaRestore}</span> <span class="mono">{restoredAt}</span>
              <span class="mono">{measure}</span> <span class="mono">{hotline}</span>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="6">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Broadcast Editor
            <span class="sub">Template + Variables -> Preview -> Push Records</span>
          </v-card-title>
          <v-card-text>
            <v-row dense>
              <v-col cols="12" md="6">
                <v-select
                  v-model="store.broadcastDraft.ticketId"
                  density="comfortable"
                  hide-details
                  item-title="label"
                  item-value="value"
                  :items="ticketOptions"
                  label="Work Order"
                  variant="outlined"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="store.broadcastDraft.audience"
                  density="comfortable"
                  hide-details
                  label="Push Target"
                  variant="outlined"
                />
              </v-col>
            </v-row>

            <v-divider class="my-4" />

            <div class="vars">
              <div class="k">Variables</div>
              <v-row class="mt-1" dense>
                <v-col cols="12" md="6">
                  <v-text-field
                    v-model="store.broadcastDraft.vars.area"
                    density="comfortable"
                    hide-details
                    label="area"
                    variant="outlined"
                  />
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field
                    v-model="store.broadcastDraft.vars.etaArrive"
                    density="comfortable"
                    hide-details
                    label="etaArrive"
                    placeholder="e.g. 2026-04-06 11:05"
                    variant="outlined"
                  />
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field
                    v-model="store.broadcastDraft.vars.etaRestore"
                    density="comfortable"
                    hide-details
                    label="etaRestore"
                    placeholder="e.g. 2026-04-06 13:30"
                    variant="outlined"
                  />
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field
                    v-model="store.broadcastDraft.vars.measure"
                    density="comfortable"
                    hide-details
                    label="measure"
                    placeholder="e.g. Isolate fault section / Replace fuse"
                    variant="outlined"
                  />
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field
                    v-model="store.broadcastDraft.vars.restoredAt"
                    density="comfortable"
                    hide-details
                    label="restoredAt"
                    placeholder="e.g. 2026-04-06 14:05"
                    variant="outlined"
                  />
                </v-col>
                <v-col cols="12" md="6">
                  <v-text-field
                    v-model="store.broadcastDraft.vars.hotline"
                    density="comfortable"
                    hide-details
                    label="hotline"
                    variant="outlined"
                  />
                </v-col>
              </v-row>
            </div>

            <v-divider class="my-4" />

            <div class="channels">
              <div class="k">Channels</div>
              <div class="muted small">Uses template channels by default, can be overridden here.</div>
              <v-select
                v-model="store.broadcastDraft.channels"
                chips
                class="mt-2"
                density="comfortable"
                hide-details
                :items="allChannels"
                label="Push Channels (Optional)"
                multiple
                variant="outlined"
              />
            </div>

            <v-divider class="my-4" />

            <div class="preview">
              <div class="k">Content Preview</div>
              <div class="box">
                {{ previewText }}
              </div>
            </div>

            <div class="cta">
              <v-btn
                class="uo-btn"
                color="warning"
                :disabled="sending"
                :loading="sending"
                variant="flat"
                @click="handleSend"
              >
                <v-icon icon="mdi-send-outline" start />
                Send & Record
              </v-btn>
              <v-btn class="uo-btn" :to="`/apps/utility-outage/restoration`" variant="tonal">
                <v-icon icon="mdi-check-decagram-outline" start />
                Next: Restoration Confirm
              </v-btn>
            </div>
          </v-card-text>
        </v-card>

        <!-- elder: persistent context indicator -->
        <div v-if="selectedContext" class="ctx-bar mt-2">
          <div class="ctx-icon">📌</div>
          <div class="ctx-body">
            <div class="ctx-label">Current Work Order</div>
            <div class="ctx-value">{{ selectedContext.title }}</div>
            <div class="ctx-meta">
              <span class="ctx-badge">ID {{ selectedContext.id }}</span>
              <span class="ctx-badge">Status {{ selectedContext.status }}</span>
              <span class="ctx-badge">Dispatch {{ selectedContext.dispatchCount }} orders</span>
              <span class="ctx-badge">Impact {{ selectedContext.impactedCount }} targets</span>
            </div>
          </div>
        </div>

        <v-card class="uo-card mt-2" rounded="xl">
          <v-card-title class="uo-title">
            Push Records
            <span class="sub">Grouped by Work Order</span>
          </v-card-title>
          <v-card-text>
            <div v-if="pushes.length > 0" class="pushes">
              <div v-for="p in pushes" :key="p.id" class="push">
                <div class="top">
                  <span class="mono">{{ p.id }}</span>
                  <span class="tag">{{ p.channels.join(' / ') }}</span>
                </div>
                <div class="muted small">Time {{ p.createdAt }} · Work Order {{ p.ticketId }} · Template {{ p.templateId }}</div>
                <div class="meta">
                  <span class="pill">Coverage {{ p.deliveredCount }}/{{ p.targetCount }}</span>
                  <span class="pill">{{ p.audience }}</span>
                  <span class="pill">Operator {{ p.operator }}</span>
                </div>
                <div class="content">{{ p.contentPreview }}</div>
              </div>
            </div>
            <div v-else class="empty">No push records.</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="3">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Recommended Rhythm
            <span class="sub">High-contrast action bar</span>
          </v-card-title>
          <v-card-text>
            <div class="tips">
              <div class="tip">Initial: Push once within 5-15 min of Work Order creation to inform ETA and hotline.</div>
              <div class="tip">Update: Update every 30-60 min during emergency repair to describe measures and restoration estimate.</div>
              <div class="tip">Restoration: Push once after confirming restoration to remind of exception feedback channel.</div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </UtilityOutageShell>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import UtilityOutageShell from '@/apps/utility-outage/components/UtilityOutageShell.vue'
  import { useUtilityOutageStore } from '@/apps/utility-outage/stores/utilityOutage'

  const store = useUtilityOutageStore()
  store.bootstrap()

  // anxious: prevent duplicate clicks
  const sending = ref(false)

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

  const handleSend = debounce(() => {
    if (sending.value) return
    sending.value = true
    store.sendBroadcast().finally(() => {
      sending.value = false
    })
  })

  const allChannels = ['SMS', 'App Push', 'Government Liaison', 'Voice Outbound', 'Digital Signage']

  const ticketOptions = computed(() => store.tickets.map(t => ({
    value: t.id,
    label: `${t.id} · ${t.title} (${t.status})`,
  })))

  const activeTemplate = computed(() => store.broadcast.templates.find(t => t.id === store.broadcastDraft.templateId) || null)

  const previewText = computed(() => {
    const tpl = activeTemplate.value
    if (!tpl) {
      return ''
    }
    return store.renderBroadcast(tpl.body, {
      ...store.broadcastDraft.vars,
      org: store.orgName,
      hotline: store.hotline,
      ticketId: store.broadcastDraft.ticketId,
    })
  })

  const pushes = computed(() => {
    // Show all pushes, most recent first
    return store.broadcast.pushes || []
  })

  function selectTemplate (id) {
    store.setBroadcastDraft({ templateId: id, channels: [] })
  }

  // new user guide
  const GUIDE_KEY = 'uo_broadcast_guide_v1'
  const showGuide = ref(false)

  const currentGuideStep = computed(() => {
    if (!store.broadcastDraft.templateId) return 'Select broadcast template'
    return 'Fill placeholders and send'
  })

  onMounted(() => {
    store.viewBroadcast()
    try {
      if (!localStorage.getItem(GUIDE_KEY)) showGuide.value = true
    } catch {}
  })

  function dismissGuide () {
    showGuide.value = false
    try {
      localStorage.setItem(GUIDE_KEY, 'true')
    } catch {}
  }

  // elder: persistent context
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
  color: rgba(226, 232, 240, 0.72);
  font-weight: 650;
  font-size: 0.85rem;
}

.tmpl-list {
  display: grid;
  gap: 10px;
}

.tmpl {
  text-align: left;
  width: 100%;
  border-radius: 16px;
  padding: 14px 14px;
  border: 1px solid rgba(255, 255, 255, 0.10);
  background: rgba(6, 10, 18, 0.55);
  transition: transform 120ms ease, border-color 120ms ease;
  position: relative;
  min-height: 80px;
  cursor: pointer;
}

.tmpl:hover {
  transform: translateY(-1px);
  border-color: rgba(255, 210, 74, 0.22);
}

.tmpl.active {
  border-color: rgba(255, 210, 74, 0.6);
  box-shadow: 0 0 0 2px rgba(255, 210, 74, 0.15) inset, 0 0 16px rgba(255, 210, 74, 0.12);
  background: rgba(255, 210, 74, 0.06);
}

.top {
  display: grid;
  gap: 4px;
}

.nm {
  font-weight: 900;
  font-size: 0.95rem;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  font-weight: 850;
}

.muted { color: rgba(226, 232, 240, 0.72); }
.small { font-size: 0.88rem; font-weight: 650; }

.chips {
  margin-top: 10px;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.chip {
  font-size: 0.82rem;
  font-weight: 850;
  color: rgba(226, 232, 240, 0.78);
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.10);
  background: rgba(4, 7, 14, 0.55);
}

/* new user guide (non-modal) */
.uo-guide-strip {
  position: sticky;
  top: 0;
  z-index: 50;
  margin-bottom: 12px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(255, 210, 74, 0.18) 0%, rgba(255, 180, 74, 0.1) 100%);
  border: 1px solid rgba(255, 210, 74, 0.3);
  box-shadow: 0 4px 14px rgba(255, 210, 74, 0.12);
}

.guide-strip-inner {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
}

.guide-strip-icon {
  font-size: 24px;
  flex-shrink: 0;
}

.guide-strip-content {
  flex: 1;
}

.guide-strip-content strong {
  display: block;
  font-size: 18px;
  color: rgba(255, 210, 74, 0.92);
  font-weight: 700;
}

.guide-strip-content small {
  display: block;
  font-size: 14px;
  color: rgba(226, 232, 240, 0.75);
  margin-top: 2px;
}

.guide-strip-btn {
  border: 1px solid rgba(255, 210, 74, 0.25);
  border-radius: 10px;
  background: rgba(255, 210, 74, 0.08);
  color: rgba(255, 210, 74, 0.92);
  padding: 8px 16px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  min-height: 44px;
  flex-shrink: 0;
  transition: all 0.2s ease;
}

.guide-strip-btn:hover {
  background: rgba(255, 210, 74, 0.15);
}
/* elder: persistent context indicator */
.ctx-bar {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  border: 1px solid rgba(255, 210, 74, 0.3);
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(255, 210, 74, 0.08), rgba(10, 18, 33, 0.5));
  padding: 10px 14px;
}

.ctx-icon {
  font-size: 1.4rem;
  flex-shrink: 0;
  margin-top: 2px;
}

.ctx-body {
  flex: 1;
}

.ctx-label {
  font-size: 0.72rem;
  font-weight: 700;
  color: rgba(255, 210, 74, 0.8);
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
  gap: 8px;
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
  color: rgba(226, 232, 240, 0.82);
}

/* selected item badge */
.selected-badge {
  margin-top: 6px;
  display: inline-block;
  font-size: 0.72rem;
  font-weight: 850;
  padding: 3px 10px;
  border-radius: 999px;
  background: linear-gradient(135deg, rgba(255, 210, 74, 0.25), rgba(255, 180, 74, 0.18));
  color: rgba(226, 232, 240, 0.95);
  border: 1px solid rgba(255, 210, 74, 0.4);
}

.hint {
  color: rgba(226, 232, 240, 0.66);
  font-size: 0.82rem;
  font-weight: 650;
  line-height: 1.6;
}

.vars .k,
.channels .k,
.preview .k {
  font-weight: 950;
}

.preview .box {
  margin-top: 10px;
  border-radius: 16px;
  padding: 12px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: radial-gradient(900px 260px at 10% 0%, rgba(30, 227, 255, 0.08), transparent 60%),
    rgba(10, 18, 33, 0.45);
  color: rgba(226, 232, 240, 0.86);
  font-weight: 650;
  line-height: 1.55;
  white-space: pre-wrap;
}

.cta {
  margin-top: 14px;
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

.pushes {
  display: grid;
  gap: 10px;
}

.push {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  background: rgba(10, 18, 33, 0.45);
  padding: 10px 12px;
}

.push .top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.tag {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 999px;
  padding: 3px 10px;
  font-size: 0.78rem;
  font-weight: 850;
  color: rgba(226, 232, 240, 0.82);
  background: rgba(6, 10, 18, 0.5);
}

.meta {
  margin-top: 10px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.pill {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(6, 10, 18, 0.45);
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 0.78rem;
  font-weight: 800;
  color: rgba(226, 232, 240, 0.8);
}

.content {
  margin-top: 10px;
  color: rgba(226, 232, 240, 0.84);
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
  background: linear-gradient(180deg, rgba(30, 227, 255, 0.07), rgba(10, 18, 33, 0.4));
  font-weight: 700;
  color: rgba(226, 232, 240, 0.82);
  line-height: 1.5;
}

.empty {
  color: rgba(226, 232, 240, 0.6);
  font-size: 0.86rem;
  font-weight: 650;
  padding: 10px 2px;
}
</style>
