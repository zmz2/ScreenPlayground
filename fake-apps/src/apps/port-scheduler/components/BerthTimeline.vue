<template>
  <v-card class="timeline-card" elevation="0">
    <div class="card-head">
      <div>
        <div class="kicker">Berth Timeline</div>
        <div class="title-row">
          <h2 class="title">24h Scheduling Window</h2>
          <span class="pill mono">{{ focusText }}</span>
        </div>
      </div>
      <div class="head-actions">
        <v-btn
          color="secondary"
          :disabled="scrolling"
          :loading="scrolling"
          size="small"
          title="Locate to currently selected task time window"
          variant="tonal"
          @click="scrollToFocus()"
        >Locate</v-btn>
        <v-btn
          color="primary"
          :disabled="simulating"
          :loading="simulating"
          size="small"
          title="Simulate a random drag operation, for demonstration"
          variant="tonal"
          @click="randomNudge()"
        >Simulate Drag</v-btn>
      </div>
    </div>

    <div class="timeline-wrap">
      <div class="axis mono">
        <div class="axis-left">Berth</div>
        <div ref="scrollEl" class="axis-right">
          <div class="axis-grid" :style="{ width: `${totalWidth}px` }">
            <div
              v-for="t in ticks"
              :key="t.ms"
              class="tick"
              :style="{ left: `${t.x}px` }"
            >
              <span>{{ t.label }}</span>
            </div>
          </div>
        </div>
      </div>

      <div class="rows">
        <div v-for="berth in store.berths" :key="berth.id" class="row">
          <button class="row-left" :class="{ active: store.selected.berthId === berth.id, 'has-assignment': hasAssignment(berth.id) }" type="button" @click="store.selectBerth(berth.id)">
            <div class="row-left-inner">
              <div class="berth-code mono">{{ berth.id }}</div>
              <div class="berth-label">{{ berth.label }}</div>
              <div class="berth-meta mono">{{ berth.lengthM }}m · {{ berth.depthM }}m</div>
              <div v-if="hasAssignment(berth.id)" class="assignment-indicator" :title="`${getAssignmentCount(berth.id)} tasks`">
                <span class="indicator-dot" :class="{ conflict: berthHasConflict(berth.id) }" />
                <span class="indicator-count">{{ getAssignmentCount(berth.id) }}</span>
              </div>
            </div>
          </button>

          <div class="row-right">
            <div class="row-track" :style="{ width: `${totalWidth}px` }">
              <div class="track-grid" />

              <TimelineBlock
                v-for="block in blocksByBerth.get(berth.id) || []"
                :key="block.assignment.id"
                :chip-text="block.chipText"
                :conflict-high="block.conflictHigh"
                :conflict-medium="block.conflictMedium"
                :left-px="block.leftPx"
                :priority="block.priority"
                :selected="store.selected.assignmentId === block.assignment.id"
                :tag="block.tag"
                :time-text="block.timeText"
                :title="block.title"
                :width-px="block.widthPx"
                @drag="onDrag(block.assignment, $event)"
                @drag-end="onDragEnd(block.assignment)"
                @select="store.selectAssignment(block.assignment.id)"
              />
            </div>
          </div>
        </div>
      </div>

      <div class="legend mono">
        <span class="dot ok" /> Normal
        <span class="dot warn" /> Conflict Warning
        <span class="dot err" /> High Risk Conflict
        <span class="muted">Drag blocks to adjust time, auto-save on release</span>
      </div>
    </div>
  </v-card>
</template>

<script setup>
  import { computed, nextTick, onActivated, onMounted, ref } from 'vue'
  import TimelineBlock from '@/apps/port-scheduler/components/TimelineBlock.vue'
  import { formatHm, makeId, minutesToMs, msToMinutes } from '@/apps/port-scheduler/services/scheduler'
  import { usePortSchedulerStore } from '@/apps/port-scheduler/stores/portScheduler'

  const store = usePortSchedulerStore()

  // Context preservation - persist selected berth ID
  const CONTEXT_KEY = 'port-scheduler-last-berth'
  const lastScrollKey = 'port-scheduler-scroll-left'

  // Restore last selected berth
  onMounted(() => {
    const savedBerthId = localStorage.getItem(CONTEXT_KEY)
    if (savedBerthId && store.berths.some(b => b.id === savedBerthId)) {
      store.selectBerth(savedBerthId)
    }
    // Restore scroll position
    const savedScroll = localStorage.getItem(lastScrollKey)
    if (savedScroll && scrollEl.value) {
      nextTick(() => {
        scrollEl.value.scrollLeft = Number.parseInt(savedScroll, 10)
      })
    }
  })

  // Preserve context to localStorage
  function saveContext () {
    if (store.selected.berthId) {
      localStorage.setItem(CONTEXT_KEY, store.selected.berthId)
    }
    if (scrollEl.value) {
      localStorage.setItem(lastScrollKey, String(scrollEl.value.scrollLeft))
    }
  }

  // Save scroll position
  function handleScroll () {
    if (scrollEl.value) {
      localStorage.setItem(lastScrollKey, String(scrollEl.value.scrollLeft))
    }
  }

  // Check if berth has tasks
  function hasAssignment (berthId) {
    return store.assignments.some(a => a.berthId === berthId)
  }

  function getAssignmentCount (berthId) {
    return store.assignments.filter(a => a.berthId === berthId).length
  }

  function berthHasConflict (berthId) {
    return store.conflicts.some(c => c.berthId === berthId)
  }

  const pxPerMinute = 2.2
  const scrollEl = ref(null)
  const scrolling = ref(false)
  const simulating = ref(false)
  let randomNudgeTimer = null

  const horizonMinutes = computed(() => {
    const h = store.horizon || null
    if (!h?.startMs || !h?.endMs) return 24 * 60
    return Math.max(1, Math.round((h.endMs - h.startMs) / (60 * 1000)))
  })

  const totalWidth = computed(() => Math.round(horizonMinutes.value * pxPerMinute))

  const ticks = computed(() => {
    const h = store.horizon || null
    if (!h?.startMs) return []
    const stepMin = 120
    const list = []
    for (let m = 0; m <= horizonMinutes.value; m += stepMin) {
      const ms = h.startMs + minutesToMs(m)
      list.push({ ms, x: Math.round(m * pxPerMinute), label: formatHm(ms) })
    }
    return list
  })

  const blocksByBerth = computed(() => {
    const map = new Map()
    const h = store.horizon || null
    const conflicts = store.conflicts || []
    const conflictByAsg = new Map()
    for (const c of conflicts) {
    ;for (const id of (c.assignmentIds || [])) {
      if (!conflictByAsg.has(id)) conflictByAsg.set(id, [])
      conflictByAsg.get(id).push(c)
    }
    }

    for (const a of store.assignments) {
      const call = store.calls.find(c => c.id === a.callId) || null
      const startMin = h ? (a.startMs - h.startMs) / (60 * 1000) : 0
      const endMin = h ? (a.endMs - h.startMs) / (60 * 1000) : startMin
      const leftPx = Math.round(startMin * pxPerMinute)
      const widthPx = Math.max(72, Math.round((endMin - startMin) * pxPerMinute))
      const cl = conflictByAsg.get(a.id) || []
      const hasHigh = cl.some(x => x.severity === 'high')
      const hasMed = !hasHigh && cl.some(x => x.severity === 'medium')

      const eqCount = Array.isArray(a.equipmentIds) ? a.equipmentIds.length : 0
      const chipText = eqCount ? `Equipment ${eqCount}` : (a.note || '')
      const timeText = `${formatHm(a.startMs)}-${formatHm(a.endMs)}`

      const item = {
        assignment: a,
        title: call?.name || a.callId,
        tag: call?.service || 'Planning',
        priority: call?.priority || '',
        timeText,
        chipText,
        leftPx,
        widthPx,
        conflictHigh: hasHigh,
        conflictMedium: hasMed,
      }
      if (!map.has(a.berthId)) map.set(a.berthId, [])
      map.get(a.berthId).push(item)
    }

    for (const [k, list] of map.entries()) {
      map.set(k, list.slice().sort((x, y) => x.leftPx - y.leftPx))
    }
    return map
  })

  const focusText = computed(() => {
    const asg = store.selectedAssignment
    if (!asg) return 'Not Selected'
    const durMin = msToMinutes((asg.endMs - asg.startMs) || 0)
    return `${formatHm(asg.startMs)} from · ${durMin}min`
  })

  const dragState = ref({
    id: '',
    baseStartMs: 0,
    lastPreviewMs: 0,
  })

  function toStartMs (baseStartMs, deltaX) {
    const deltaMin = deltaX / pxPerMinute
    const next = baseStartMs + minutesToMs(deltaMin)
    // Snap 5 minutes.
    const snap = 5 * 60 * 1000
    return Math.round(next / snap) * snap
  }

  function onDrag (assignment, { deltaX }) {
    if (!assignment) return
    if (dragState.value.id !== assignment.id) {
      dragState.value = { id: assignment.id, baseStartMs: assignment.startMs, lastPreviewMs: assignment.startMs }
    }
    const nextStart = toStartMs(dragState.value.baseStartMs, deltaX)
    dragState.value.lastPreviewMs = nextStart
    store.moveAssignmentPreview({ assignmentId: assignment.id, startMs: nextStart })
  }

  async function onDragEnd (assignment) {
    if (!assignment) return
    const st = dragState.value
    if (st.id !== assignment.id) return
    dragState.value = { id: '', baseStartMs: 0, lastPreviewMs: 0 }
    await store.moveAssignmentCommit({ assignmentId: assignment.id, startMs: st.lastPreviewMs })
  }

  async function scrollToFocus () {
    if (scrolling.value) return
    scrolling.value = true
    await nextTick()
    const el = scrollEl.value
    const asg = store.selectedAssignment
    const h = store.horizon
    if (!el || !asg || !h) {
      scrolling.value = false
      return
    }
    const center = ((asg.startMs - h.startMs) / (60 * 1000)) * pxPerMinute
    el.scrollLeft = Math.max(0, center - el.clientWidth * 0.45)
    saveContext()
    setTimeout(() => {
      scrolling.value = false
    }, 300)
  }

  async function randomNudge () {
    if (randomNudgeTimer || simulating.value) return
    simulating.value = true
    randomNudgeTimer = setTimeout(() => {
      randomNudgeTimer = null
    }, 800)
    const asg = store.selectedAssignment
    if (!asg) {
      simulating.value = false
      return
    }
    const delta = (Math.random() < 0.5 ? -1 : 1) * minutesToMs(Math.floor(Math.random() * 35 + 10))
    const next = asg.startMs + delta
    store.toast('Simulate drag: time window offset generated', 'info')
    store.moveAssignmentPreview({ assignmentId: asg.id, startMs: next })
    await store.moveAssignmentCommit({ assignmentId: asg.id, startMs: next })
    store.selected.focusTimeMs = next
    setTimeout(() => {
      simulating.value = false
    }, 500)
  }
</script>

<style scoped>
.timeline-card {
  border-radius: 0;
  background: transparent;
  border: 0;
}

.card-head {
  padding: 14px 14px 10px;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.14);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.06), transparent);
}

.kicker {
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(255, 255, 255, 0.66);
}

.title-row {
  display: flex;
  gap: 10px;
  align-items: baseline;
}

.title {
  margin: 4px 0 0;
  font-size: 16px;
  font-weight: 800;
  letter-spacing: 0.01em;
  color: rgba(255, 255, 255, 0.94);
}

.pill {
  padding: 2px 10px;
  border-radius: 999px;
  border: 1px solid rgba(246, 195, 67, 0.22);
  background: rgba(246, 195, 67, 0.08);
  color: rgba(255, 255, 255, 0.86);
  font-size: 12px;
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}

.timeline-wrap {
  padding: 0 0 10px;
}

.axis {
  display: grid;
  grid-template-columns: 160px 1fr;
  gap: 0;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}

.axis-left {
  padding: 10px 12px;
  color: rgba(255, 255, 255, 0.7);
  background: rgba(255, 255, 255, 0.04);
  border-right: 1px solid rgba(255, 255, 255, 0.12);
}

.axis-right {
  overflow: auto;
  position: relative;
}

.axis-grid {
  height: 40px;
  position: relative;
}

.tick {
  position: absolute;
  top: 0;
  height: 40px;
  display: flex;
  align-items: center;
  border-left: 1px solid rgba(255, 255, 255, 0.12);
  padding-left: 8px;
  color: rgba(255, 255, 255, 0.62);
  font-size: 12px;
}

.rows {
  max-height: 620px;
  overflow: auto;
}

.row {
  display: grid;
  grid-template-columns: 160px 1fr;
  border-bottom: 1px solid rgba(255, 255, 255, 0.08);
}

.row-left {
  text-align: left;
  padding: 14px 14px 12px;
  background: rgba(255, 255, 255, 0.035);
  border: 0;
  border-right: 1px solid rgba(255, 255, 255, 0.12);
  cursor: pointer;
  color: rgba(255, 255, 255, 0.92);
  /* Elder: Larger touch target */
  min-height: 72px;
  min-width: 80px;
}

.row-left.active {
  background: rgba(31, 119, 210, 0.15);
  box-shadow: inset 0 0 0 1px rgba(31, 119, 210, 0.22);
}

.row-left.active .row-left-inner {
  position: relative;
}

.row-left.active .row-left-inner::after {
  content: '';
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 3px;
  background: linear-gradient(180deg, #1f77d2, #0b4f8a);
  border-radius: 0 2px 2px 0;
}

.row-left.has-assignment .row-left-inner {
  padding-right: 8px;
}

.row-left-inner {
  position: relative;
}

.assignment-indicator {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
}

.indicator-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: rgba(31, 119, 210, 0.7);
}

.indicator-dot.conflict {
  background: rgba(239, 83, 80, 0.85);
  animation: pulse-dot 1.5s ease-in-out infinite;
}

@keyframes pulse-dot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(1.2); }
}

.indicator-count {
  font-size: 10px;
  color: rgba(255, 255, 255, 0.55);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}

.berth-code {
  font-weight: 900;
  letter-spacing: 0.06em;
  font-size: 15px;
}

.berth-label {
  margin-top: 6px;
  font-size: 14px;
  color: rgba(255, 255, 255, 0.78);
}

.berth-meta {
  margin-top: 4px;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.55);
}

.row-right {
  overflow: hidden;
}

.row-track {
  position: relative;
  height: 86px;
}

.track-grid {
  position: absolute;
  inset: 0;
  background:
    repeating-linear-gradient(
      90deg,
      rgba(255, 255, 255, 0.06) 0,
      rgba(255, 255, 255, 0.06) 1px,
      transparent 1px,
      transparent 44px
    );
  opacity: 0.7;
}

.legend {
  padding: 10px 14px 12px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  color: rgba(255, 255, 255, 0.72);
  font-size: 12px;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
}

.dot {
  width: 10px;
  height: 10px;
  border-radius: 99px;
  display: inline-block;
  margin-right: 6px;
}

.ok {
  background: rgba(31, 119, 210, 0.75);
}
.warn {
  background: rgba(246, 195, 67, 0.85);
}
.err {
  background: rgba(239, 83, 80, 0.85);
}

.muted {
  color: rgba(255, 255, 255, 0.55);
}
</style>
