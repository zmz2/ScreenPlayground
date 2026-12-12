<template>
  <IncidentCommandShell title="Command Overview">
    <!-- 1. NEWBIE: Fixed top guide strip (non-overlay) -->
    <div v-if="showGuideStrip" class="ic-guide-strip">
      <div class="guide-strip-inner">
        <span class="guide-strip-icon">
          <svg
            fill="none"
            height="20"
            stroke="currentColor"
            stroke-width="1.5"
            viewBox="0 0 24 24"
            width="20"
          >
            <path d="M12 2L2 7v10l10 5 10-5V7L12 2z" />
            <path d="M12 12L2 7M12 12l10-5M12 12v10" />
          </svg>
        </span>
        <div class="guide-strip-content">
          <strong>Incident Command: Select Event → View Situation → Advance Tasks → Record Milestones</strong>
          <small>Current Step: {{ currentGuideStep }} | Click event card to select | Advance task status flow</small>
        </div>
        <button class="guide-strip-btn" type="button" @click="dismissGuideStrip">Collapse</button>
      </div>
    </div>

    <!-- Toast Notification -->
    <div v-if="toastText" class="ic-toast" :class="`toast-${toastType}`">
      <span>{{ toastText }}</span>
    </div>

    <!-- Elder Context: Current Event Persistence Indicator -->
    <div v-if="persistedContext" class="context-indicator">
      <div class="ctx-label">Current Event</div>
      <div class="ctx-title">{{ persistedContext.title }}</div>
      <div class="ctx-meta">
        <span class="ctx-badge">Grade {{ persistedContext.grade }}</span>
        <span class="ctx-badge">{{ persistedContext.taskCount }} Tasks</span>
        <span class="ctx-badge">Milestones {{ persistedContext.nodeStatus }}</span>
      </div>
    </div>
    <!-- Brand Header Bar -->
    <div class="brand-bar">
      <div class="brand-left">
        <div class="brand-icon">
          <svg fill="none" height="20" viewBox="0 0 24 24" width="20">
            <path d="M12 2L2 7v10l10 5 10-5V7L12 2z" stroke="currentColor" stroke-linejoin="round" stroke-width="2" />
            <path d="M12 12L2 7M12 12l10-5M12 12v10" stroke="currentColor" stroke-linejoin="round" stroke-width="2" />
          </svg>
        </div>
        <div class="brand-info">
          <span class="brand-name">{{ store.orgName }}</span>
          <span class="brand-divider">|</span>
          <span class="brand-center">{{ store.centerLine }}</span>
        </div>
      </div>
      <div class="brand-right">
        <div class="status-indicator">
          <span class="status-dot" />
          <span class="status-text">Live Monitoring</span>
        </div>
        <div class="timestamp">
          <svg fill="none" height="14" viewBox="0 0 24 24" width="14">
            <circle
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              stroke-width="2"
            />
            <path d="M12 6v6l4 2" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
          </svg>
          {{ store.refreshedAt }}
        </div>
      </div>
    </div>

    <!-- Inline Tooltip System (newbie) -->
    <div aria-live="polite" class="ic-tooltips">
      <div v-if="tooltipVisible === 'grade'" class="ic-tooltip-box">
        <div class="tooltip-title">Event Classification Guide</div>
        <div class="tooltip-body">
          <div class="tooltip-row"><span class="t-grade danger">Level I</span>Extraordinary Major - Cross-regional impact or major personnel/property risk</div>
          <div class="tooltip-row"><span class="t-grade warning">Level II</span>Major - Core business interruption, requires multi-department coordination</div>
          <div class="tooltip-row"><span class="t-grade amber">Level III</span>Significant - Local impact, requires unified resource dispatch</div>
          <div class="tooltip-row"><span class="t-grade muted">Level IV</span>General - Controllable impact, handled per standard procedures</div>
        </div>
      </div>
      <div v-if="tooltipVisible === 'task'" class="ic-tooltip-box">
        <div class="tooltip-title">Collaborative Task Guide</div>
        <div class="tooltip-body">
          <p>Collaborative tasks are the smallest unit of cross-department cooperation. Each task requires:</p>
          <ul>
            <li><strong>Responsible Person/Role</strong> - Executor</li>
            <li><strong>Priority P0/P1/P2</strong> - P0 is highest</li>
            <li><strong>Communication Channel</strong> - Government IM/Radio Group/Dispatch Hotline etc.</li>
          </ul>
          <p>Tasks flow through "Pending → In Progress → Pending Review → Completed".</p>
        </div>
      </div>
      <div v-if="tooltipVisible === 'critical'" class="ic-tooltip-box">
        <div class="tooltip-title">Critical Milestone Guide</div>
        <div class="tooltip-body">
          <p>Critical milestones are mandatory checkpoints in the incident handling process.</p>
          <p>Nodes marked in red are critical and must be completed and recorded before the <span class="highlight">expected time</span>.</p>
          <p>Click "Mark Complete" to record the actual completion time of a milestone.</p>
        </div>
      </div>
      <div v-if="tooltipVisible === 'handover'" class="ic-tooltip-box">
        <div class="tooltip-title">Shift Handover Guide</div>
        <div class="tooltip-body">
          <p>Handover logs are used to pass to the next shift:</p>
          <ul>
            <li>Current event status and classification</li>
            <li>Ongoing collaborative tasks</li>
            <li>Pending critical milestones</li>
          </ul>
          <p>Using a checklist is recommended to ensure no omissions during handover.</p>
        </div>
      </div>
    </div>

    <v-row dense>
      <v-col cols="12" md="7">
        <v-card class="ic-surface" rounded="xl">
          <v-card-title class="ic-title">
            Situation Summary
            <span class="ic-sub">Currently selected event and key risk points</span>
          </v-card-title>
          <v-card-text>
            <div v-if="store.selectedEvent" class="summary-head">
              <div class="summary-title">
                <span class="name">{{ store.selectedEvent.title }}</span>
                <SeverityPill :level="store.selectedEvent.currentGrade" />
              </div>
              <div class="summary-meta">
                <span>{{ store.selectedEvent.location }}</span>
                <span aria-hidden="true" class="dot" />
                <span>Reported {{ store.selectedEvent.startedAt }}</span>
                <span aria-hidden="true" class="dot" />
                <span>Source {{ store.selectedEvent.reporter }}</span>
              </div>
              <div class="summary-body">
                {{ store.selectedEvent.summary }}
              </div>
              <div class="tag-row">
                <v-chip
                  v-for="tag in store.selectedEvent.riskTags"
                  :key="tag"
                  class="ic-chip"
                  size="small"
                  variant="flat"
                >
                  {{ tag }}
                </v-chip>
              </div>
            </div>

            <v-divider class="my-4" />

            <div class="summary-grid">
              <div
                aria-label="Collaborative Task Guide"
                class="metric metric-tooltip"
                role="button"
                tabindex="0"
                @blur="hideTooltip"
                @focus="showTooltip('task')"
                @mouseenter="showTooltip('task')"
                @mouseleave="hideTooltip"
              >
                <div class="k">Collaborative Tasks <span class="info-icon">?</span></div>
                <div class="v">{{ store.tasksForSelectedEvent.length }}</div>
                <div class="h">Tasks linked to current event</div>
              </div>
              <div
                aria-label="Critical Milestone Guide"
                class="metric metric-tooltip"
                role="button"
                tabindex="0"
                @blur="hideTooltip"
                @focus="showTooltip('critical')"
                @mouseenter="showTooltip('critical')"
                @mouseleave="hideTooltip"
              >
                <div class="k">Critical Milestones <span class="info-icon">?</span></div>
                <div class="v">{{ criticalDone }}/{{ criticalTotal }}</div>
                <div class="h">Dispatch milestone completion</div>
              </div>
              <div
                aria-label="Shift Handover Guide"
                class="metric metric-tooltip"
                role="button"
                tabindex="0"
                @blur="hideTooltip"
                @focus="showTooltip('handover')"
                @mouseenter="showTooltip('handover')"
                @mouseleave="hideTooltip"
              >
                <div class="k">Current Shift Handover <span class="info-icon">?</span></div>
                <div class="v">{{ store.handoverForCurrentShift.length }}</div>
                <div class="h">Handover records (current shift)</div>
              </div>
              <div class="metric">
                <div class="k">Pending Review</div>
                <div class="v">{{ taskPendingReview }}</div>
                <div class="h">Tasks in review queue</div>
              </div>
            </div>

            <div class="cta-row">
              <v-btn color="warning" :to="`/apps/incident-command/events`" variant="flat">Adjust Grade</v-btn>
              <v-btn :to="`/apps/incident-command/collaboration`" variant="tonal">Collaborative Tasks</v-btn>
              <v-btn :to="`/apps/incident-command/dispatch`" variant="tonal">Dispatch Timeline</v-btn>
            </div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="5">
        <v-card class="ic-surface" rounded="xl">
          <v-card-title class="ic-title">
            Quick Queue
            <span class="ic-sub">Next actions for tasks and milestones</span>
          </v-card-title>
          <v-card-text>
            <div class="queue">
              <div class="queue-block">
                <div class="queue-label">Tasks Pending Review</div>
                <div v-if="reviewTasks.length > 0" class="queue-list">
                  <div v-for="t in reviewTasks.slice(0, 4)" :key="t.id" class="queue-item">
                    <div class="q-title">{{ t.title }}</div>
                    <div class="q-meta">
                      <span class="pill">{{ t.owner }}</span>
                      <span class="pill">{{ t.channel }}</span>
                      <span class="pill">{{ t.updatedAt }}</span>
                    </div>
                    <v-btn
                      class="q-btn"
                      :disabled="!!advancingTaskId"
                      :loading="advancingTaskId === t.id"
                      size="small"
                      variant="tonal"
                      @click="advanceTaskWithToast(t.id)"
                    >{{ advancingTaskId === t.id ? 'Processing...' : 'Advance to Complete' }}</v-btn>
                  </div>
                </div>
                <div v-else class="empty">
                  <div class="empty-illustration">
                    <svg fill="none" height="56" viewBox="0 0 64 64" width="56">
                      <circle
                        cx="32"
                        cy="32"
                        r="28"
                        stroke="currentColor"
                        stroke-dasharray="4 3"
                        stroke-width="2"
                      />
                      <path
                        d="M22 32l8 8 16-16"
                        stroke="currentColor"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="3"
                      />
                    </svg>
                  </div>
                  <div class="empty-title">Task Review Queue Empty</div>
                  <div class="empty-desc">All tasks have been processed, no items pending review</div>
                  <div class="empty-action">
                    <span class="empty-hint">Go to</span>
                    <v-btn class="empty-link" size="small" :to="`/apps/incident-command/collaboration`" variant="tonal">Collaborative Tasks</v-btn>
                    <span class="empty-hint">to create new tasks</span>
                  </div>
                </div>
              </div>

              <div class="queue-block">
                <div class="queue-label">Incomplete Critical Milestones</div>
                <div v-if="criticalPending.length > 0" class="queue-list">
                  <div v-for="n in criticalPending.slice(0, 4)" :key="n.id" class="queue-item">
                    <div class="q-title">{{ n.label }}</div>
                    <div class="q-meta">
                      <span class="pill">Expected {{ n.expectedAt }}</span>
                      <span class="pill">Critical</span>
                    </div>
                    <v-btn
                      class="q-btn"
                      color="warning"
                      :disabled="!!markingNodeId"
                      :loading="markingNodeId === n.id"
                      size="small"
                      variant="flat"
                      @click="markNodeDoneWithToast(n.id)"
                    >{{ markingNodeId === n.id ? 'Recording...' : 'Mark Complete' }}</v-btn>
                  </div>
                </div>
                <div v-else class="empty empty-success">
                  <div class="empty-illustration">
                    <svg fill="none" height="56" viewBox="0 0 64 64" width="56">
                      <circle
                        cx="32"
                        cy="32"
                        r="28"
                        stroke="currentColor"
                        stroke-dasharray="4 3"
                        stroke-width="2"
                      />
                      <path
                        d="M20 33l9 9 18-18"
                        stroke="currentColor"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="3"
                      />
                    </svg>
                  </div>
                  <div class="empty-title">All Critical Milestones Completed</div>
                  <div class="empty-desc">Critical milestones for the current event have been completed with quality assurance</div>
                  <div class="empty-action">
                    <span class="empty-hint">Go to</span>
                    <v-btn class="empty-link" size="small" :to="`/apps/incident-command/dispatch`" variant="tonal">Dispatch Timeline</v-btn>
                    <span class="empty-hint">to add other milestone records</span>
                  </div>
                </div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-row class="mt-2" dense>
      <v-col cols="12">
        <v-card class="ic-surface" rounded="xl">
          <v-card-title class="ic-title">
            Event Geographic Distribution
            <span class="ic-sub">Risk heat markers (click marker to jump to event details)</span>
          </v-card-title>
          <v-card-text>
            <div class="risk-map-container">
              <div ref="riskMapRef" class="risk-map">
                <svg class="risk-map-svg" :viewBox="`0 0 ${mapWidth} ${mapHeight}`">
                  <defs>
                    <radialGradient id="heatmapGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stop-color="rgba(220,38,38,0.4)" />
                      <stop offset="100%" stop-color="rgba(220,38,38,0)" />
                    </radialGradient>
                    <filter id="pulse">
                      <feGaussianBlur result="blur" stdDeviation="2" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <!-- Grid background -->
                  <pattern id="grid" height="40" patternUnits="userSpaceOnUse" width="40">
                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(255,255,255,0.03)" stroke-width="1" />
                  </pattern>
                  <rect fill="url(#grid)" height="100%" width="100%" />
                  <!-- Heatmap circles -->
                  <circle
                    v-for="evt in eventsWithCoords"
                    :key="'heat-' + evt.id"
                    :cx="evt.mapX"
                    :cy="evt.mapY"
                    fill="url(#heatmapGlow)"
                    :opacity="getHeatOpacity(evt)"
                    r="60"
                  />
                  <!-- Connection lines between related events -->
                  <line
                    v-for="(conn, idx) in eventConnections"
                    :key="'conn-' + idx"
                    stroke="rgba(255,122,24,0.5)"
                    stroke-dasharray="6 4"
                    stroke-width="2"
                    :x1="conn.x1"
                    :x2="conn.x2"
                    :y1="conn.y1"
                    :y2="conn.y2"
                  />
                  <!-- Event markers -->
                  <g
                    v-for="evt in eventsWithCoords"
                    :key="'marker-' + evt.id"
                    class="map-marker-group"
                    style="cursor: pointer;"
                    @click="goToEvent(evt.id)"
                  >
                    <circle
                      :cx="evt.mapX"
                      :cy="evt.mapY"
                      :fill="getMarkerFill(evt)"
                      filter="url(#pulse)"
                      r="18"
                      :stroke="getMarkerStroke(evt)"
                      stroke-width="3"
                    />
                    <circle
                      :cx="evt.mapX"
                      :cy="evt.mapY"
                      fill="#fff"
                      :opacity="evt.id === store.selectedEventId ? 1 : 0.8"
                      r="8"
                    />
                    <text
                      fill="#f0f7ff"
                      font-size="11"
                      font-weight="700"
                      text-anchor="middle"
                      :x="evt.mapX"
                      :y="evt.mapY - 28"
                    >{{ evt.currentGrade }}</text>
                    <text
                      fill="#c8ddf0"
                      font-size="10"
                      text-anchor="middle"
                      :x="evt.mapX"
                      :y="evt.mapY + 34"
                    >{{ truncateTitle(evt.title) }}</text>
                  </g>
                </svg>
                <div class="map-legend">
                  <div class="legend-title">Legend</div>
                  <div class="legend-item">
                    <span class="legend-dot legend-dot--danger" />
                    Level I/II Events
                  </div>
                  <div class="legend-item">
                    <span class="legend-dot legend-dot--warning" />
                    Level III Events
                  </div>
                  <div class="legend-item">
                    <span class="legend-dot legend-dot--info" />
                    Level IV Events
                  </div>
                  <div class="legend-item">
                    <span class="legend-line" />
                    Related Events
                  </div>
                </div>
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-row class="mt-2" dense>
      <v-col cols="12">
        <v-card class="ic-surface" rounded="xl">
          <v-card-title class="ic-title">
            New Event
            <span class="ic-sub">Enter incident information and establish command context</span>
          </v-card-title>
          <v-card-text>
            <div class="event-form-grid">
              <label class="form-field">
                <span>Event Title</span>
                <input
                  v-model="store.eventDraft.title"
                  placeholder="Example: Power outage in south district"
                  type="text"
                  @input="store.error = ''"
                >
              </label>
              <label class="form-field">
                <span>Location</span>
                <input
                  v-model="store.eventDraft.location"
                  placeholder="Example: Intersection of South Avenue and Construction Road"
                  type="text"
                >
              </label>
              <label class="form-field">
                <span>Reporter/Unit</span>
                <input
                  v-model="store.eventDraft.reporter"
                  placeholder="Example: South District Power Station"
                  type="text"
                >
              </label>
              <label class="form-field">
                <span>Event Grade</span>
                <select v-model="store.eventDraft.currentGrade">
                  <option v-for="opt in store.gradeOptions" :key="opt.value" :value="opt.value">
                    {{ opt.label }}
                  </option>
                </select>
              </label>
              <label class="form-field form-field--wide">
                <span>Situation Summary</span>
                <textarea
                  v-model="store.eventDraft.summary"
                  placeholder="Briefly describe current situation and impact scope..."
                  rows="2"
                />
              </label>
              <label class="form-field form-field--wide">
                <span>Risk Tags (comma separated)</span>
                <input
                  v-model="store.eventDraft.riskTags"
                  placeholder="Example: Evacuation,Traffic disruption,Secondary disaster"
                  type="text"
                >
              </label>
            </div>
            <div v-if="store.error" class="form-error">{{ store.error }}</div>
            <div class="form-actions">
              <v-btn
                color="warning"
                variant="flat"
                @click="store.createEvent()"
              >
                Create Event
              </v-btn>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-row class="mt-2" dense>
      <v-col cols="12">
        <v-card class="ic-surface" rounded="xl">
          <v-card-title class="ic-title">
            Event List
            <span class="ic-sub">Quick context switching by grade</span>
          </v-card-title>
          <v-card-text>
            <v-row dense>
              <v-col v-for="evt in store.events" :key="evt.id" cols="12" md="4">
                <v-card
                  class="evt-card"
                  :class="{ active: evt.id === store.selectedEventId }"
                  rounded="xl"
                  @click="store.selectEvent(evt.id)"
                >
                  <v-card-text>
                    <div class="evt-top">
                      <div class="evt-title">{{ evt.title }}</div>
                      <SeverityPill :level="evt.currentGrade" />
                    </div>
                    <div class="evt-meta">
                      <span class="muted">{{ evt.location }}</span>
                      <span aria-hidden="true" class="dot" />
                      <span class="muted">{{ evt.startedAt }}</span>
                    </div>
                    <div class="evt-summary">{{ evt.summary }}</div>
                  </v-card-text>
                </v-card>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </IncidentCommandShell>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useIncidentCommandStore } from '@/apps/incident-command/stores/incidentCommand'

  const store = useIncidentCommandStore()
  const router = useRouter()
  const toastText = ref('')
  const toastType = ref('success')
  const advancingTaskId = ref(null)
  const markingNodeId = ref(null)
  let toastTimer = null
  let advanceTimer = null
  let nodeTimer = null

  // ===== Tooltip visibility state (newbie) =====
  const tooltipVisible = ref('')

  function showTooltip (id) {
    tooltipVisible.value = id
  }
  function hideTooltip () {
    tooltipVisible.value = ''
  }

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  function advanceTaskWithToast (taskId) {
    if (advanceTimer || advancingTaskId.value) return
    advanceTimer = setTimeout(() => {
      advanceTimer = null
    }, 800)
    advancingTaskId.value = taskId
    store.advanceTask(taskId)
    showToast('Task advanced to completion', 'success')
    setTimeout(() => {
      advancingTaskId.value = null
    }, 500)
  }

  function markNodeDoneWithToast (nodeId) {
    if (nodeTimer || markingNodeId.value) return
    nodeTimer = setTimeout(() => {
      nodeTimer = null
    }, 800)
    markingNodeId.value = nodeId
    store.markDispatchNodeDone(nodeId)
    showToast('Milestone completion recorded', 'success')
    setTimeout(() => {
      markingNodeId.value = null
    }, 500)
  }

  const criticalNodes = computed(() => store.selectedDispatchNodes.filter(n => n.critical))
  const criticalTotal = computed(() => criticalNodes.value.length)
  const criticalDone = computed(() => criticalNodes.value.filter(n => String(n.actualAt || '').trim()).length)

  const reviewTasks = computed(() => store.tasksForSelectedEvent.filter(t => t.status === 'Pending Review'))
  const taskPendingReview = computed(() => reviewTasks.value.length)

  const criticalPending = computed(() => store.selectedDispatchNodes.filter(n => n.critical && !String(n.actualAt || '').trim()))

  const mapWidth = 800
  const mapHeight = 300
  const riskMapRef = ref(null)

  const eventsWithCoords = computed(() => {
    const padding = 80
    const events = store.events.filter(e => e.lat && e.lng)
    if (events.length === 0) return []
    const lats = events.map(e => e.lat)
    const lngs = events.map(e => e.lng)
    const minLat = Math.min(...lats)
    const maxLat = Math.max(...lats)
    const minLng = Math.min(...lngs)
    const maxLng = Math.max(...lngs)
    const latRange = maxLat - minLat || 0.01
    const lngRange = maxLng - minLng || 0.01
    return events.map(evt => ({
      ...evt,
      mapX: padding + ((evt.lng - minLng) / lngRange) * (mapWidth - padding * 2),
      mapY: padding + ((maxLat - evt.lat) / latRange) * (mapHeight - padding * 2),
    }))
  })

  const eventConnections = computed(() => {
    const conns = []
    const coords = eventsWithCoords.value
    for (const evt of store.events) {
      if (!evt.relatedEvents) continue
      for (const relId of evt.relatedEvents) {
        const from = coords.find(c => c.id === evt.id)
        const to = coords.find(c => c.id === relId)
        if (from && to) {
          conns.push({ x1: from.mapX, y1: from.mapY, x2: to.mapX, y2: to.mapY })
        }
      }
    }
    return conns
  })

  function getMarkerFill (evt) {
    const grade = evt.currentGrade
    if (grade === 'I' || grade === 'II') return 'rgba(220,38,38,0.9)'
    if (grade === 'III') return 'rgba(255,152,0,0.9)'
    return 'rgba(33,150,243,0.9)'
  }

  function getMarkerStroke (evt) {
    const grade = evt.currentGrade
    if (grade === 'I' || grade === 'II') return '#ff6b6b'
    if (grade === 'III') return '#ffab40'
    return '#64b5f6'
  }

  function getHeatOpacity (evt) {
    const grade = evt.currentGrade
    if (grade === 'I' || grade === 'II') return 0.7
    if (grade === 'III') return 0.4
    return 0.2
  }

  function truncateTitle (title) {
    return title.length > 10 ? title.slice(0, 10) + '…' : title
  }

  function goToEvent (id) {
    store.selectEvent(id)
    router.push('/apps/incident-command/events')
  }

  // 1. NEWBIE: Guide strip state (non-overlay)
  const GUIDE_STRIP_KEY = 'ic_guide_strip_v1'
  const showGuideStrip = ref(false)

  const currentGuideStep = computed(() => {
    if (!store.selectedEvent) return 'Select Event'
    return 'View Situation'
  })

  function checkFirstTimeUser () {
    try {
      showGuideStrip.value = !localStorage.getItem(GUIDE_STRIP_KEY)
    } catch {}
  }

  function dismissGuideStrip () {
    showGuideStrip.value = false
    try {
      localStorage.setItem(GUIDE_STRIP_KEY, 'true')
    } catch {}
  }

  // Elder Context: persisted event context for remembering where user left off
  const persistedContext = computed(() => {
    const evt = store.selectedEvent
    if (!evt) return null
    const nodes = store.selectedDispatchNodes || []
    const critNodes = nodes.filter(n => n.critical)
    const doneNodes = critNodes.filter(n => String(n.actualAt || '').trim())
    return {
      id: evt.id,
      title: evt.title,
      grade: evt.currentGrade,
      taskCount: store.tasksForSelectedEvent.length,
      nodeStatus: `${doneNodes.length}/${critNodes.length}`,
    }
  })

  // Context persistence: save/restore selected event across page reloads (elder)
  const contextPersistKey = 'ic_persisted_context'

  function persistCurrentContext () {
    try {
      const ctx = persistedContext.value
      if (ctx) {
        sessionStorage.setItem(contextPersistKey, JSON.stringify(ctx))
      }
    } catch {}
  }

  function restorePersistedContext () {
    try {
      const saved = sessionStorage.getItem(contextPersistKey)
      if (saved) {
        const ctx = JSON.parse(saved)
        if (ctx.id && ctx.id !== store.selectedEventId) {
          store.selectEvent(ctx.id)
        }
      }
    } catch {}
  }

  onMounted(() => {
    checkFirstTimeUser()
    restorePersistedContext()
  })

  // Persist context when selected event changes (elder context retention)
  watch(() => store.selectedEventId, () => {
    persistCurrentContext()
  })
</script>

<style scoped>
/* Brand Header Bar */
.brand-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px 20px;
  margin-bottom: 16px;
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(220, 38, 38, 0.18) 0%, rgba(12, 28, 48, 0.92) 60%);
  border: 1px solid rgba(220, 38, 38, 0.35);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  position: relative;
  overflow: hidden;
}

.brand-bar::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, rgba(220, 38, 38, 0.9), rgba(255, 100, 100, 0.6), rgba(220, 38, 38, 0.9));
}

.brand-bar::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 120px;
  height: 100%;
  background: linear-gradient(90deg, rgba(255, 255, 255, 0.03), transparent);
  pointer-events: none;
}

.brand-left {
  display: flex;
  align-items: center;
  gap: 14px;
  position: relative;
  z-index: 1;
}

.brand-icon {
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(220, 38, 38, 0.5), rgba(180, 20, 20, 0.3));
  border: 1px solid rgba(220, 38, 38, 0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #ffa0a0;
  box-shadow: 0 0 20px rgba(220, 38, 38, 0.35);
}

.brand-info {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-name {
  font-weight: 900;
  font-size: 1.05rem;
  color: #fff;
  letter-spacing: -0.01em;
  text-shadow: 0 0 20px rgba(255, 122, 24, 0.3);
}

.brand-divider {
  color: rgba(255, 122, 24, 0.5);
  font-weight: 300;
}

.brand-center {
  font-weight: 600;
  font-size: 0.9rem;
  color: rgba(255, 200, 160, 0.95);
}

.brand-right {
  display: flex;
  align-items: center;
  gap: 20px;
  position: relative;
  z-index: 1;
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(220, 38, 38, 0.2);
  border: 1px solid rgba(220, 38, 38, 0.4);
}

.status-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #4ade80;
  box-shadow: 0 0 10px rgba(74, 222, 128, 0.8);
  animation: statusPulse 2s ease-in-out infinite;
}

@keyframes statusPulse {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.7; transform: scale(0.9); }
}

.status-text {
  font-size: 0.82rem;
  font-weight: 700;
  color: #86efac;
  letter-spacing: 0.04em;
}

.timestamp {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  font-weight: 600;
  color: rgba(220, 235, 255, 0.9);
}

.timestamp svg {
  opacity: 0.7;
}

/* Dark emergency command surface */
.ic-surface {
  border: 1px solid rgba(255, 255, 255, 0.07);
  background: rgba(12, 28, 48, 0.85);
  backdrop-filter: blur(20px);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4), inset 0 1px 0 rgba(255, 255, 255, 0.08);
  position: relative;
  overflow: hidden;
  transition: all 250ms ease;
}

.ic-surface::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, rgba(220, 38, 38, 0.95), rgba(255, 100, 100, 0.75), rgba(220, 38, 38, 0.95));
  opacity: 1;
}

.ic-surface:hover {
  box-shadow: 0 12px 44px rgba(0, 0, 0, 0.45), inset 0 1px 0 rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.1);
}

.ic-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-weight: 900;
  letter-spacing: -0.02em;
  color: #f0f7ff;
  font-size: 1.1rem;
  padding-bottom: 4px;
  border-bottom: 1px solid rgba(255, 122, 24, 0.18);
}

.ic-sub {
  font-size: 0.84rem;
  font-weight: 600;
  color: rgba(220, 240, 255, 0.98);
  letter-spacing: 0.02em;
}

.summary-head .summary-title {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.summary-head .name {
  font-weight: 900;
  font-size: 1.2rem;
  letter-spacing: -0.02em;
  color: #f0f7ff;
  text-shadow: 0 0 24px rgba(255, 122, 24, 0.25);
}

.summary-meta {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  color: #e8f0ff;
  font-size: 0.9rem;
}

.dot {
  width: 5px;
  height: 5px;
  border-radius: 999px;
  background: rgba(255, 122, 24, 1);
  box-shadow: 0 0 8px rgba(255, 122, 24, 0.7);
}

.summary-body {
  margin-top: 14px;
  line-height: 1.7;
  color: #f5f9ff;
  font-size: 0.94rem;
  padding: 14px 16px;
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.03) 100%);
  border-radius: 12px;
  border-left: 4px solid rgba(255, 122, 24, 0.85);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
  transition: all 200ms ease;
}

.summary-body:hover {
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.1) 0%, rgba(255, 255, 255, 0.04) 100%);
  border-left-color: rgba(255, 140, 60, 1);
}

.tag-row {
  margin-top: 14px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.ic-chip {
  background: rgba(255, 122, 24, 0.15);
  border: 1px solid rgba(255, 122, 24, 0.35);
  color: #ffd4b0;
  cursor: default;
  transition: all 200ms ease;
  font-weight: 600;
  min-height: 28px;
  min-width: 44px;
}

.ic-chip:hover {
  background: rgba(255, 122, 24, 0.3);
  border-color: rgba(255, 122, 24, 0.65);
  color: #ffe8d0;
  transform: translateY(-2px);
  box-shadow: 0 6px 16px rgba(255, 122, 24, 0.35);
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 14px;
}

.metric {
  border-radius: 20px;
  padding: 18px 16px 16px;
  background: rgba(255, 255, 255, 0.08);
  border: 1px solid rgba(255, 255, 255, 0.1);
  position: relative;
  overflow: hidden;
  box-shadow: 0 6px 24px rgba(0, 0, 0, 0.3), 0 0 36px rgba(255, 122, 24, 0.1);
  transition: all 250ms cubic-bezier(0.4, 0, 0.2, 1);
}

.metric::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, rgba(255, 122, 24, 0.8), rgba(255, 122, 24, 0.4), rgba(255, 122, 24, 0.8));
  opacity: 0;
  transition: opacity 250ms ease;
}

.metric:hover::before {
  opacity: 1;
}

.metric:hover {
  border-color: rgba(255, 122, 24, 0.4);
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.4), 0 0 24px rgba(255, 122, 24, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.1);
  transform: translateY(-4px) scale(1.01);
}

.metric .k {
  font-size: 0.84rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(215, 235, 255, 0.95);
  font-weight: 800;
}

.metric .v {
  margin-top: 10px;
  font-weight: 900;
  font-size: 2.2rem;
  color: #fafcff;
  letter-spacing: -0.03em;
  line-height: 1;
  text-shadow: 0 0 36px rgba(255, 122, 24, 0.5);
  transition: all 300ms ease;
}

.metric .h {
  margin-top: 6px;
  font-size: 0.9rem;
  font-weight: 500;
  color: rgba(220, 235, 255, 0.95);
  line-height: 1.45;
}

.cta-row {
  margin-top: 16px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

/* Primary CTA - maximally authoritative red */
.cta-row .v-btn:first-child {
  background: linear-gradient(135deg, rgba(220, 38, 38, 1), rgba(120, 8, 8, 1)) !important;
  color: #fff !important;
  font-weight: 900;
  box-shadow: 0 8px 32px rgba(220, 38, 38, 0.85), 0 0 60px rgba(220, 38, 38, 0.45), inset 0 1px 0 rgba(255, 220, 220, 0.35);
  border: 1px solid rgba(255, 120, 120, 0.95);
  letter-spacing: 0.04em;
  min-height: 50px;
  padding: 0 26px;
  transition: all 250ms cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.cta-row .v-btn:first-child::before {
  content: '';
  position: absolute;
  top: 0;
  left: -100%;
  width: 100%;
  height: 100%;
  background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.15), transparent);
  transition: left 500ms ease;
}

.cta-row .v-btn:first-child:hover::before {
  left: 100%;
}

.cta-row .v-btn:first-child:hover {
  background: linear-gradient(135deg, rgba(240, 50, 50, 1), rgba(160, 15, 15, 1)) !important;
  box-shadow: 0 14px 56px rgba(220, 38, 38, 1), 0 0 100px rgba(220, 38, 38, 0.6), inset 0 1px 0 rgba(255, 220, 220, 0.4);
  transform: translateY(-3px) scale(1.03);
}

.cta-row .v-btn:first-child:active {
  transform: translateY(-1px) scale(0.98);
}

.cta-row .v-btn:first-child:focus-visible {
  outline: 2px solid rgba(255, 180, 100, 0.95);
  outline-offset: 3px;
  box-shadow: 0 0 0 6px rgba(255, 140, 40, 0.3), 0 0 30px rgba(220, 38, 38, 0.6);
}

/* Secondary CTA - clean outlined style */
.cta-row .v-btn:not(:first-child) {
  border: 1px solid rgba(255, 122, 24, 0.4);
  color: rgba(255, 210, 170, 0.98) !important;
  background: rgba(255, 122, 24, 0.08) !important;
  font-weight: 700;
  min-height: 46px;
  transition: all 200ms ease;
}

.cta-row .v-btn:not(:first-child):hover {
  border-color: rgba(255, 122, 24, 0.7);
  background: rgba(255, 122, 24, 0.18) !important;
  color: #ffe8d0 !important;
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(255, 122, 24, 0.28);
}

.cta-row .v-btn:not(:first-child):focus-visible {
  outline: 2px solid rgba(255, 180, 100, 0.95);
  outline-offset: 3px;
  box-shadow: 0 0 0 6px rgba(255, 140, 40, 0.3), 0 0 20px rgba(255, 122, 24, 0.4);
  border-color: rgba(255, 140, 60, 1);
}

.queue {
  display: grid;
  gap: 20px;
}

.queue-block {
  border-radius: 20px;
  border: 1px solid rgba(255, 255, 255, 0.07);
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.08) 0%, rgba(255, 255, 255, 0.03) 100%);
  padding: 16px;
  position: relative;
  overflow: hidden;
  transition: all 250ms ease;
}

.queue-block:last-child {
  background: linear-gradient(160deg, rgba(220, 38, 38, 0.12) 0%, rgba(220, 38, 38, 0.04) 100%);
  border-color: rgba(220, 38, 38, 0.35);
}

.queue-block::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent, rgba(255, 122, 24, 0.6), transparent);
}

.queue-block:last-child::before {
  background: linear-gradient(90deg, transparent, rgba(220, 38, 38, 0.9), transparent);
  height: 3px;
}

.queue-label {
  font-weight: 900;
  color: #f0f7ff;
  letter-spacing: -0.01em;
  font-size: 0.92rem;
  padding-left: 12px;
  border-left: 3px solid rgba(255, 122, 24, 0.85);
  display: flex;
  align-items: center;
  gap: 10px;
}

.queue-label::before {
  content: '';
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: rgba(255, 122, 24, 1);
  box-shadow: 0 0 10px rgba(255, 122, 24, 0.7);
  animation: pulseDot 2s ease-in-out infinite;
}

.queue-block:last-child .queue-label::before {
  background: rgba(220, 38, 38, 1);
  box-shadow: 0 0 16px rgba(220, 38, 38, 0.9);
}

.queue-block:last-child .queue-label {
  border-left-color: rgba(220, 50, 50, 0.95);
  color: #fff;
}

@keyframes pulseDot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(0.85); }
}

.queue-list {
  margin-top: 12px;
  display: grid;
  gap: 12px;
}

.queue-item {
  border-radius: 20px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  background: rgba(255, 255, 255, 0.07);
  padding: 16px 18px;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.06);
  transition: all 250ms cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.queue-item::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 4px;
  height: 100%;
  background: linear-gradient(180deg, rgba(220, 38, 38, 1), rgba(140, 15, 15, 0.95));
  box-shadow: 0 0 24px rgba(220, 38, 38, 0.9);
  transition: all 250ms ease;
}

.queue-item:hover {
  border-color: rgba(220, 38, 38, 0.55);
  box-shadow: 0 14px 36px rgba(220, 38, 38, 0.28), 0 0 28px rgba(220, 38, 38, 0.18);
  transform: translateY(-4px);
  background: rgba(220, 38, 38, 0.1);
}

.queue-item:hover::before {
  width: 5px;
  box-shadow: 0 0 32px rgba(220, 38, 38, 1);
}

.q-title {
  font-weight: 900;
  color: #f0f7ff;
  font-size: 1rem;
  letter-spacing: -0.01em;
  line-height: 1.3;
}

.q-meta {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.pill {
  font-size: 0.8rem;
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.1);
  border: 1px solid rgba(255, 255, 255, 0.18);
  color: #e0efff;
  font-weight: 600;
  transition: all 200ms ease;
}

.pill:hover {
  background: rgba(255, 255, 255, 0.16);
  transform: scale(1.02);
}

.q-btn {
  margin-top: 14px;
  width: 100%;
  min-height: 44px;
  font-weight: 800;
  letter-spacing: 0.03em;
  transition: all 250ms cubic-bezier(0.4, 0, 0.2, 1);
}

.q-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 8px 24px rgba(220, 60, 30, 0.45);
}

.empty {
  margin-top: 12px;
  padding: 28px 20px;
  border-radius: 20px;
  border: 1px dashed rgba(255, 122, 24, 0.3);
  background: linear-gradient(180deg, rgba(255, 122, 24, 0.06) 0%, rgba(255, 255, 255, 0.02) 100%);
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  transition: all 300ms ease;
}

.empty:hover {
  border-color: rgba(255, 122, 24, 0.5);
  background: linear-gradient(180deg, rgba(255, 122, 24, 0.1) 0%, rgba(255, 255, 255, 0.03) 100%);
}

.empty-illustration {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: rgba(255, 122, 24, 0.12);
  border: 1px solid rgba(255, 122, 24, 0.25);
  display: flex;
  align-items: center;
  justify-content: center;
  color: rgba(255, 160, 100, 0.85);
  margin-bottom: 4px;
  transition: all 300ms ease;
}

.empty:hover .empty-illustration {
  transform: scale(1.05);
  background: rgba(255, 122, 24, 0.18);
}

.empty-success {
  border-color: rgba(74, 222, 128, 0.3);
  background: linear-gradient(180deg, rgba(74, 222, 128, 0.06) 0%, rgba(255, 255, 255, 0.02) 100%);
}

.empty-success:hover {
  border-color: rgba(74, 222, 128, 0.5);
  background: linear-gradient(180deg, rgba(74, 222, 128, 0.1) 0%, rgba(255, 255, 255, 0.03) 100%);
}

.empty-success .empty-illustration {
  background: rgba(74, 222, 128, 0.12);
  border-color: rgba(74, 222, 128, 0.25);
  color: rgba(74, 222, 128, 0.85);
}

.empty-title {
  font-weight: 800;
  font-size: 0.98rem;
  color: #f0f7ff;
  letter-spacing: -0.01em;
}

.empty-desc {
  font-size: 0.85rem;
  color: #a0b8d0;
  font-weight: 500;
  line-height: 1.5;
}

.empty-action {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 4px;
}

.empty-hint {
  font-size: 0.82rem;
  color: #8a9fb5;
  font-weight: 500;
}

.empty-link {
  min-height: 32px !important;
  font-size: 0.8rem !important;
  font-weight: 700 !important;
}

/* Focus-visible ring for interactive elements in this page */
.q-btn:focus-visible,
.cta-row .v-btn:focus-visible,
.ic-chip:focus-visible,
.evt-card:focus-visible {
  outline: 2px solid rgba(255, 180, 100, 0.95);
  outline-offset: 3px;
  box-shadow: 0 0 0 6px rgba(255, 140, 40, 0.3), 0 0 20px rgba(255, 122, 24, 0.4);
}

.brand-bar:focus-within {
  outline: 2px solid rgba(255, 180, 100, 0.7);
  outline-offset: 3px;
}

/* Global focus enhancement for all interactive elements */
:deep(.v-btn):focus-visible {
  outline: 2px solid rgba(255, 180, 100, 0.95);
  outline-offset: 3px;
  box-shadow: 0 0 0 6px rgba(255, 140, 40, 0.3);
}

/* Event cards with severity border */
.evt-card {
  cursor: pointer;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.07);
  transition: all 250ms cubic-bezier(0.4, 0, 0.2, 1);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.05);
  position: relative;
  overflow: hidden;
  min-height: 80px;
}

.evt-card::after {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, transparent 60%, rgba(255, 122, 24, 0.08) 100%);
  opacity: 0;
  transition: opacity 250ms ease;
  pointer-events: none;
}

.evt-card:hover {
  transform: translateY(-5px) scale(1.01);
  box-shadow: 0 18px 44px rgba(0, 0, 0, 0.4), 0 0 28px rgba(255, 122, 24, 0.18), inset 0 1px 0 rgba(255, 255, 255, 0.09);
  background: rgba(255, 255, 255, 0.12);
  border-color: rgba(255, 122, 24, 0.5);
}

.evt-card:hover::after {
  opacity: 1;
}

.evt-card.active {
  border-color: rgba(255, 140, 60, 1) !important;
  box-shadow: 0 16px 50px rgba(255, 122, 24, 0.55), 0 0 40px rgba(255, 122, 24, 0.4);
  background: linear-gradient(135deg, rgba(255, 122, 24, 0.28) 0%, rgba(255, 80, 20, 0.15) 100%);
  transform: translateY(-4px) scale(1.01);
}

.evt-card.active::after {
  background: linear-gradient(135deg, transparent 40%, rgba(255, 122, 24, 0.15) 100%);
  opacity: 1;
}

.evt-card:focus-visible {
  outline: 2px solid rgba(255, 180, 100, 0.9);
  outline-offset: 3px;
  box-shadow: 0 0 0 6px rgba(255, 140, 40, 0.3), 0 0 24px rgba(255, 122, 24, 0.4);
}

.evt-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.evt-title {
  font-weight: 900;
  color: #f0f7ff;
  letter-spacing: -0.02em;
  font-size: 1.02rem;
}

.evt-meta {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  font-size: 0.9rem;
}

.muted {
  color: #c8ddf0;
}

.evt-summary {
  margin-top: 12px;
  color: #d8e8ff;
  line-height: 1.7;
  font-size: 0.92rem;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

/* ===== Toast Notification ===== */
.ic-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 13px;
  font-weight: 600;
  animation: ic-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.25);
  text-align: center;
  max-width: 90vw;
}

.ic-toast.toast-success {
  background: linear-gradient(145deg, #28a745 0%, #1e7e34 100%);
  color: #fff;
  border: 1px solid rgba(40, 167, 69, 0.4);
}

.ic-toast.toast-error {
  background: linear-gradient(145deg, #dc3545 0%, #a71d2a 100%);
  color: #fff;
  border: 1px solid rgba(220, 53, 69, 0.4);
}

@keyframes ic-toast-in {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

/* ===== First-time User Guide ===== */
.guide-overlay {
  position: fixed;
  inset: 0;
  z-index: 100;
  background: rgba(6, 19, 33, 0.92);
  backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  animation: guideFadeIn 0.3s ease-out;
}

@keyframes guideFadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.guide-card {
  background: linear-gradient(160deg, #0d1520 0%, #080c14 100%);
  border: 1.5px solid rgba(220, 38, 38, 0.35);
  border-radius: 22px;
  padding: 28px;
  max-width: 420px;
  width: 100%;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.7), 0 0 40px rgba(220, 38, 38, 0.1);
  animation: guidePopIn 0.4s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes guidePopIn {
  from { opacity: 0; transform: scale(0.9) translateY(20px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}

.guide-icon {
  width: 56px;
  height: 56px;
  border-radius: 16px;
  background: linear-gradient(145deg, rgba(220, 38, 38, 0.3) 0%, rgba(184, 48, 0, 0.2) 100%);
  color: #dc3545;
  display: flex;
  align-items: center;
  justify-content: center;
  margin: 0 auto 16px;
  box-shadow: 0 6px 20px rgba(220, 38, 38, 0.25);
}

.guide-icon svg {
  width: 28px;
  height: 28px;
}

.guide-card h3 {
  margin: 0 0 20px;
  font-size: 20px;
  font-weight: 800;
  text-align: center;
  background: linear-gradient(135deg, #ffd493 0%, #ffffff 50%, #ffd493 100%);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

.guide-steps {
  display: grid;
  gap: 14px;
  margin-bottom: 20px;
}

.guide-step {
  display: flex;
  gap: 14px;
  align-items: flex-start;
  padding: 14px;
  background: rgba(26, 18, 8, 0.5);
  border-radius: 14px;
  border: 1px solid rgba(220, 38, 38, 0.15);
}

.step-num {
  width: 28px;
  height: 28px;
  border-radius: 50%;
  background: linear-gradient(145deg, #dc3545 0%, #a71d2a 100%);
  color: #fff;
  font-size: 14px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 4px 12px rgba(220, 38, 38, 0.35);
}

.step-content {
  flex: 1;
}

.step-content strong {
  display: block;
  font-size: 14px;
  font-weight: 700;
  color: #f0f7ff;
  margin-bottom: 4px;
}

.step-content p {
  margin: 0;
  font-size: 12px;
  color: rgba(220, 235, 255, 0.8);
  line-height: 1.5;
}

.guide-field-legend {
  background: rgba(26, 18, 8, 0.4);
  border-radius: 14px;
  padding: 16px;
  margin-bottom: 20px;
  border: 1px solid rgba(61, 123, 191, 0.15);
}

.guide-field-legend h4 {
  margin: 0 0 12px;
  font-size: 12px;
  font-weight: 700;
  color: rgba(220, 235, 255, 0.8);
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.guide-field-legend dl {
  margin: 0;
  display: grid;
  gap: 10px;
}

.guide-field-legend dt {
  font-size: 13px;
  font-weight: 700;
  color: #ffd493;
}

.guide-field-legend dd {
  margin: 0;
  font-size: 12px;
  color: rgba(220, 235, 255, 0.8);
  line-height: 1.5;
}

.guide-actions {
  display: flex;
  justify-content: center;
}

.guide-btn-secondary {
  padding: 12px 32px;
  border-radius: 14px;
  background: linear-gradient(145deg, rgba(220, 38, 38, 0.2) 0%, rgba(184, 48, 0, 0.15) 100%);
  border: 1.5px solid rgba(220, 38, 38, 0.4);
  color: #ffd493;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
  font-family: inherit;
  min-height: 48px;
}

.guide-btn-secondary:hover {
  background: linear-gradient(145deg, rgba(220, 38, 38, 0.3) 0%, rgba(184, 48, 0, 0.25) 100%);
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(220, 38, 38, 0.2);
}

.guide-btn-secondary:focus-visible {
  outline: none;
  box-shadow: 0 0 0 3px rgba(255, 212, 147, 0.25);
}

/* 1. NEWBIE: Guide Strip (Fixed Top, Non-overlay) */
.ic-guide-strip {
  position: sticky;
  top: 0;
  z-index: 50;
  margin-bottom: 12px;
  border-radius: 12px;
  background: linear-gradient(135deg, rgba(220, 38, 38, 0.2) 0%, rgba(120, 8, 8, 0.15) 100%);
  border: 1px solid rgba(220, 38, 38, 0.35);
  box-shadow: 0 4px 14px rgba(220, 38, 38, 0.15);
}

.guide-strip-inner {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 16px;
}

.guide-strip-icon {
  font-size: 20px;
  flex-shrink: 0;
  color: #ffa0a0;
}

.guide-strip-icon svg {
  display: block;
}

.guide-strip-content {
  flex: 1;
}

.guide-strip-content strong {
  display: block;
  font-size: 15px;
  color: #ffd493;
  font-weight: 700;
}

.guide-strip-content small {
  display: block;
  font-size: 12px;
  color: rgba(220, 235, 255, 0.85);
  margin-top: 2px;
}

.guide-strip-btn {
  border: 1px solid rgba(255, 122, 24, 0.3);
  border-radius: 8px;
  background: rgba(255, 122, 24, 0.1);
  color: #ffd493;
  padding: 6px 14px;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  flex-shrink: 0;
  min-height: 36px;
}

.guide-strip-btn:hover {
  background: rgba(255, 122, 24, 0.2);
}

/* ===== Elder Context Indicator ===== */
.context-indicator {
  position: fixed;
  top: 80px;
  right: 20px;
  z-index: 50;
  border: 1px solid rgba(255, 122, 24, 0.35);
  border-radius: 16px;
  background: linear-gradient(135deg, rgba(220, 38, 38, 0.12), rgba(12, 28, 48, 0.92));
  padding: 12px 16px;
  min-width: 220px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.4);
  animation: ctxSlideIn 0.3s ease-out;
}

@keyframes ctxSlideIn {
  from { opacity: 0; transform: translateX(20px); }
  to { opacity: 1; transform: translateX(0); }
}

.ctx-label {
  font-size: 0.7rem;
  font-weight: 700;
  color: rgba(255, 122, 24, 0.8);
  text-transform: uppercase;
  letter-spacing: 0.08em;
  margin-bottom: 4px;
}

.ctx-title {
  font-weight: 900;
  font-size: 0.95rem;
  color: #f0f7ff;
  margin-bottom: 6px;
  text-shadow: 0 0 16px rgba(255, 122, 24, 0.2);
}

.ctx-meta {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.ctx-badge {
  font-size: 0.72rem;
  font-weight: 700;
  padding: 3px 8px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.5);
  color: rgba(220, 235, 255, 0.82);
}

/* ===== Inline Tooltip System (newbie) ===== */
.ic-tooltips {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 80;
  pointer-events: none;
}

.ic-tooltip-box {
  background: linear-gradient(135deg, rgba(12, 28, 48, 0.98), rgba(8, 20, 36, 0.98));
  border: 1.5px solid rgba(255, 122, 24, 0.4);
  border-radius: 18px;
  padding: 16px 20px;
  max-width: 380px;
  box-shadow: 0 12px 40px rgba(0, 0, 0, 0.6), 0 0 30px rgba(255, 122, 24, 0.15);
  animation: tooltipPopIn 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes tooltipPopIn {
  from { opacity: 0; transform: translateY(12px) scale(0.95); }
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.tooltip-title {
  font-weight: 800;
  font-size: 0.92rem;
  color: #ffd493;
  margin-bottom: 10px;
  padding-bottom: 8px;
  border-bottom: 1px solid rgba(255, 122, 24, 0.25);
}

.tooltip-body {
  font-size: 0.84rem;
  color: rgba(220, 235, 255, 0.9);
  line-height: 1.6;
}

.tooltip-body p {
  margin: 0 0 8px;
}

.tooltip-body ul {
  margin: 6px 0;
  padding-left: 18px;
}

.tooltip-body li {
  margin-bottom: 4px;
}

.tooltip-row {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
}

.t-grade {
  font-weight: 800;
  font-size: 0.8rem;
  padding: 2px 8px;
  border-radius: 999px;
  min-width: 48px;
  text-align: center;
}

.t-grade.danger { background: rgba(220, 38, 38, 0.8); color: #fff; }
.t-grade.warning { background: rgba(220, 80, 20, 0.8); color: #fff; }
.t-grade.amber { background: rgba(255, 198, 80, 0.8); color: #5a3800; }
.t-grade.muted { background: rgba(40, 70, 100, 0.8); color: #e6f0ff; }

.highlight {
  color: #ffd493;
  font-weight: 700;
}

/* Metric tooltip trigger (newbie) */
.metric-tooltip {
  cursor: help;
  position: relative;
}

.metric-tooltip:focus-visible {
  outline: 2px solid rgba(255, 180, 100, 0.9);
  outline-offset: 3px;
  box-shadow: 0 0 0 6px rgba(255, 140, 40, 0.3);
}

.info-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  background: rgba(255, 122, 24, 0.3);
  border: 1px solid rgba(255, 122, 24, 0.5);
  color: #ffd493;
  font-size: 10px;
  font-weight: 900;
  font-style: normal;
  margin-left: 6px;
  vertical-align: middle;
  transition: all 0.2s ease;
}

.metric-tooltip:hover .info-icon {
  background: rgba(255, 122, 24, 0.5);
  transform: scale(1.15);
}

/* Event Creation Form */
.event-form-grid {
  display: grid;
  gap: 16px;
  grid-template-columns: 1fr 1fr;
}

.form-field {
  display: grid;
  gap: 6px;
}

.form-field--wide {
  grid-column: 1 / -1;
}

.form-field span {
  font-size: 0.82rem;
  font-weight: 700;
  color: #d8e8ff;
  letter-spacing: 0.02em;
}

.form-field input,
.form-field select,
.form-field textarea {
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 10px;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.06);
  color: #f0f7ff;
  font: inherit;
  font-size: 0.9rem;
  transition: all 200ms ease;
}

.form-field input:focus,
.form-field select:focus,
.form-field textarea:focus {
  outline: none;
  border-color: rgba(255, 122, 24, 0.6);
  background: rgba(255, 255, 255, 0.09);
  box-shadow: 0 0 0 3px rgba(255, 122, 24, 0.15);
}

.form-field input::placeholder,
.form-field textarea::placeholder {
  color: rgba(200, 220, 240, 0.5);
}

.form-field textarea {
  resize: vertical;
  min-height: 60px;
}

.form-error {
  margin-top: 12px;
  padding: 10px 14px;
  border-radius: 10px;
  background: rgba(220, 38, 38, 0.15);
  border: 1px solid rgba(220, 38, 38, 0.4);
  color: #ffa0a0;
  font-size: 0.88rem;
  font-weight: 600;
}

.form-actions {
  margin-top: 16px;
  display: flex;
  justify-content: flex-start;
}

.risk-map-container {
  width: 100%;
  overflow: hidden;
}
.risk-map {
  position: relative;
  width: 100%;
  background: linear-gradient(135deg, rgba(10,20,40,0.9) 0%, rgba(6,14,28,0.95) 100%);
  border-radius: 16px;
  border: 1px solid rgba(255,255,255,0.06);
  padding: 12px;
  min-height: 200px;
}
.risk-map-svg {
  width: 100%;
  height: auto;
  display: block;
}
.map-marker-group:hover circle:first-of-type {
  r: 22;
}
.map-legend {
  position: absolute;
  bottom: 16px;
  right: 16px;
  background: rgba(10,20,40,0.92);
  border-radius: 10px;
  padding: 10px 14px;
  border: 1px solid rgba(255,255,255,0.1);
}
.legend-title {
  font-weight: 800;
  font-size: 0.72rem;
  color: #ffd493;
  margin-bottom: 8px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}
.legend-item {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 0.72rem;
  color: #c8ddf0;
  margin-bottom: 4px;
}
.legend-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
}
.legend-dot--danger { background: rgba(220,38,38,0.9); }
.legend-dot--warning { background: rgba(255,152,0,0.9); }
.legend-dot--info { background: rgba(33,150,243,0.9); }
.legend-line {
  display: inline-block;
  width: 20px;
  height: 2px;
  background: rgba(255,122,24,0.5);
  border-top: 2px dashed rgba(255,122,24,0.5);
}
@media (max-width: 768px) {
  .ic-overview__metrics { grid-template-columns: 1fr; }
  .ic-overview__quick { grid-template-columns: 1fr; }
  .ic-event-cards { grid-template-columns: 1fr; }
  .ic-overview__actions { flex-direction: column; align-items: stretch; }
  .guide-card { display: none; }
  .risk-map-container { min-height: 150px; }
  .map-legend { display: none; }
}
@media (max-width: 375px) {
  .ic-overview__metrics { grid-template-columns: 1fr; }
  .metric { padding: 12px; }
  .metric .v { font-size: 20px; }
  .metric .k { font-size: 11px; }
}
</style>
