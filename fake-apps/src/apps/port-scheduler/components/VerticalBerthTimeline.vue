<template>
  <div class="berth-timeline">
    <!-- Top: Berths arranged horizontally -->
    <div class="timeline-header">
      <div class="time-label">Time</div>
      <div class="berth-headers">
        <div
          v-for="berth in store.berths"
          :key="berth.id"
          class="berth-header"
          :class="{ active: store.selected.berthId === berth.id }"
          :data-testid="`ps-berth-${berth.id}`"
          @click="store.selectBerth(berth.id)"
        >
          <div class="berth-code">{{ berth.id }}</div>
          <div class="berth-label">{{ berth.label }}</div>
          <div class="berth-stats">
            <span class="stat">{{ berth.lengthM }}m</span>
            <span class="stat-dot" />
            <span class="stat">{{ getAssignmentCount(berth.id) }} ops</span>
          </div>
        </div>
      </div>
    </div>

    <!-- Scroll area: Timeline vertical layout -->
    <div ref="scrollContainer" class="scroll-container" @scroll="handleScroll">
      <div class="timeline-body" :style="{ height: `${totalHeight}px` }">
        <!-- Time ticks -->
        <div class="time-axis">
          <div v-for="t in ticks" :key="t.ms" class="time-mark" :style="{ top: `${t.y}px` }">
            <span class="time-label">{{ t.label }}</span>
            <div class="time-line" />
          </div>
        </div>

        <!-- Berth columns and assignment blocks -->
        <div class="berth-columns">
          <div v-for="berth in store.berths" :key="berth.id" class="berth-column">
            <!-- Grid lines -->
            <div class="grid-lines">
              <div v-for="t in ticks" :key="'grid-' + t.ms" class="grid-line" :style="{ top: `${t.y}px` }" />
            </div>

            <!-- Assignment blocks -->
            <div
              v-for="block in blocksByBerth.get(berth.id) || []"
              :key="block.assignment.id"
              class="assignment-block"
              :class="{
                selected: store.selected.assignmentId === block.assignment.id,
                'conflict-high': block.conflictHigh,
                'conflict-medium': block.conflictMedium,
              }"
              :style="{
                top: `${block.topPx}px`,
                height: `${block.heightPx}px`,
              }"
              :data-testid="`ps-assignment-block-${block.assignment.id}`"
              @click="store.selectAssignment(block.assignment.id)"
              @mousedown="startDrag($event, block.assignment)"
            >
              <div class="block-content">
                <div class="block-title">{{ block.title }}</div>
                <div class="block-time">{{ block.timeText }}</div>
                <div v-if="block.chipText" class="block-chip">{{ block.chipText }}</div>
                <div v-if="block.priority" class="block-priority">{{ block.priority }}</div>
              </div>
              <div class="drag-handle">⋮⋮</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Legend -->
    <div class="legend">
      <span class="legend-dot ok" /> Normal
      <span class="legend-dot warn" /> Conflict Warning
      <span class="legend-dot err" /> High Risk Conflict
      <span class="legend-muted">Drag task blocks up/down to adjust time</span>
    </div>
  </div>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import { formatHm, minutesToMs } from '@/apps/port-scheduler/services/scheduler'
  import { usePortSchedulerStore } from '@/apps/port-scheduler/stores/portScheduler'

  const store = usePortSchedulerStore()
  const scrollContainer = ref(null)

  const pxPerMinute = 0.8

  const horizonMinutes = computed(() => {
    const h = store.horizon || null
    if (!h?.startMs || !h?.endMs) return 24 * 60
    return Math.max(1, Math.round((h.endMs - h.startMs) / (60 * 1000)))
  })

  const totalHeight = computed(() => Math.round(horizonMinutes.value * pxPerMinute))

  const ticks = computed(() => {
    const h = store.horizon || null
    if (!h?.startMs) return []
    const stepMin = 60
    const list = []
    for (let m = 0; m <= horizonMinutes.value; m += stepMin) {
      const ms = h.startMs + minutesToMs(m)
      list.push({ ms, y: Math.round(m * pxPerMinute), label: formatHm(ms) })
    }
    return list
  })

  const blocksByBerth = computed(() => {
    const map = new Map()
    const h = store.horizon || null
    const conflicts = store.conflicts || []
    const conflictByAsg = new Map()
    for (const c of conflicts) {
      for (const id of (c.assignmentIds || [])) {
        if (!conflictByAsg.has(id)) conflictByAsg.set(id, [])
        conflictByAsg.get(id).push(c)
      }
    }

    for (const a of store.assignments) {
      const call = store.calls.find(c => c.id === a.callId) || null
      const startMin = h ? (a.startMs - h.startMs) / (60 * 1000) : 0
      const endMin = h ? (a.endMs - h.startMs) / (60 * 1000) : startMin
      const topPx = Math.round(startMin * pxPerMinute)
      const heightPx = Math.max(36, Math.round((endMin - startMin) * pxPerMinute))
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
        topPx,
        heightPx,
        conflictHigh: hasHigh,
        conflictMedium: hasMed,
      }
      if (!map.has(a.berthId)) map.set(a.berthId, [])
      map.get(a.berthId).push(item)
    }

    for (const [k, list] of map.entries()) {
      map.set(k, list.slice().sort((x, y) => x.topPx - y.topPx))
    }
    return map
  })

  function getAssignmentCount (berthId) {
    return store.assignments.filter(a => a.berthId === berthId).length
  }

  function berthHasConflict (berthId) {
    return store.conflicts.some(c => c.berthId === berthId)
  }

  const dragState = ref({
    id: '',
    baseStartMs: 0,
    lastPreviewMs: 0,
    startY: 0,
    scrollStart: 0,
    dragging: false,
  })

  function toStartMs (baseStartMs, deltaY) {
    const deltaMin = deltaY / pxPerMinute
    const next = baseStartMs + minutesToMs(deltaMin)
    const snap = 5 * 60 * 1000
    return Math.round(next / snap) * snap
  }

  function startDrag (e, assignment) {
    if (e.button !== 0) return
    e.preventDefault()
    e.stopPropagation()
    if (!assignment) return

    dragState.value = {
      id: assignment.id,
      baseStartMs: assignment.startMs,
      lastPreviewMs: assignment.startMs,
      startY: e.clientY,
      scrollStart: scrollContainer.value ? scrollContainer.value.scrollTop : 0,
      dragging: false,
    }
    store.selectAssignment(assignment.id)

    const onMove = ev => {
      const moveDelta = Math.abs(ev.clientY - dragState.value.startY)
      if (!dragState.value.dragging && moveDelta < 3) return
      if (!dragState.value.dragging) {
        dragState.value.dragging = true
        store.startMoveAssignment(assignment.id)
      }

      const scrollDelta = scrollContainer.value ? scrollContainer.value.scrollTop - dragState.value.scrollStart : 0
      const deltaY = ev.clientY - dragState.value.startY + scrollDelta
      const nextStart = toStartMs(dragState.value.baseStartMs, deltaY)
      dragState.value.lastPreviewMs = nextStart
      store.moveAssignmentPreview({ assignmentId: assignment.id, startMs: nextStart })
    }

    const onUp = async () => {
      document.removeEventListener('mousemove', onMove)
      document.removeEventListener('mouseup', onUp)
      if (!dragState.value.dragging) {
        dragState.value = { id: '', baseStartMs: 0, lastPreviewMs: 0, startY: 0, scrollStart: 0, dragging: false }
        return
      }
      const st = dragState.value
      if (st.id !== assignment.id) return
      dragState.value = { id: '', baseStartMs: 0, lastPreviewMs: 0, startY: 0, scrollStart: 0, dragging: false }
      await store.moveAssignmentCommit({ assignmentId: assignment.id, startMs: st.lastPreviewMs })
    }

    document.addEventListener('mousemove', onMove)
    document.addEventListener('mouseup', onUp)
  }

  function handleScroll () {
    if (scrollContainer.value) {
      localStorage.setItem('port-scheduler-scroll-top', String(scrollContainer.value.scrollTop))
    }
  }
</script>

<style scoped>
.berth-timeline {
  display: flex;
  flex-direction: column;
  height: 100%;
  background: #fff;
  overflow: hidden;
}

/* Top berth bar */
.timeline-header {
  display: flex;
  border-bottom: 2px solid #e0e0e0;
  background: #f8f9fa;
  flex-shrink: 0;
}

.time-label {
  width: 70px;
  padding: 12px 8px;
  color: #999;
  font-size: 12px;
  font-weight: 600;
  border-right: 1px solid #e0e0e0;
  flex-shrink: 0;
}

.berth-headers {
  display: flex;
  flex: 1;
  overflow-x: auto;
}

.berth-header {
  flex: 1;
  min-width: 140px;
  padding: 10px 8px;
  border-right: 1px solid #e0e0e0;
  cursor: pointer;
  transition: background 0.15s;
}

.berth-header:hover {
  background: #e8e8e8;
}

.berth-header.active {
  background: rgba(31, 119, 210, 0.08);
}

.berth-code {
  font-weight: 900;
  font-size: 14px;
  color: #333;
}

.berth-label {
  font-size: 11px;
  color: #666;
  margin-top: 2px;
}

.berth-stats {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 4px;
  font-size: 10px;
  color: #999;
}

.stat-dot {
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: #ccc;
}

/* Scroll area */
.scroll-container {
  flex: 1;
  overflow: auto;
  position: relative;
}

.timeline-body {
  position: relative;
}

/* Time axis */
.time-axis {
  position: absolute;
  left: 0;
  top: 0;
  width: 70px;
  z-index: 2;
  background: #fafafa;
  border-right: 1px solid #e0e0e0;
}

.time-mark {
  position: absolute;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  padding: 0 6px;
}

.time-label {
  font-size: 11px;
  color: #888;
  white-space: nowrap;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.time-line {
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 1px;
  background: #e8e8e8;
  z-index: -1;
}

/* Berth columns */
.berth-columns {
  display: flex;
  margin-left: 70px;
  position: relative;
}

.berth-column {
  flex: 1;
  min-width: 140px;
  position: relative;
  border-right: 1px solid #e0e0e0;
}

.grid-lines {
  position: absolute;
  inset: 0;
  pointer-events: none;
}

.grid-line {
  position: absolute;
  left: 0;
  right: 0;
  height: 1px;
  background: #f0f0f0;
}

/* Assignment blocks */
.assignment-block {
  position: absolute;
  left: 4px;
  right: 4px;
  border-radius: 6px;
  padding: 6px 24px 6px 8px;
  cursor: grab;
  background: linear-gradient(135deg, rgba(31, 119, 210, 0.85), rgba(31, 119, 210, 0.7));
  color: #fff;
  overflow: hidden;
  border: 2px solid transparent;
  user-select: none;
  transition: transform 0.1s, box-shadow 0.1s;
}

.assignment-block:active {
  cursor: grabbing;
}

.assignment-block:hover {
  transform: scale(1.02);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
}

.assignment-block.selected {
  border-color: #1f77d2;
  box-shadow: 0 0 0 2px rgba(31, 119, 210, 0.3);
}

.assignment-block.conflict-high {
  background: linear-gradient(135deg, rgba(239, 83, 80, 0.9), rgba(239, 83, 80, 0.75));
}

.assignment-block.conflict-medium {
  background: linear-gradient(135deg, rgba(246, 195, 67, 0.9), rgba(246, 195, 67, 0.75));
  color: #333;
}

.block-content {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.block-title {
  font-weight: 700;
  font-size: 12px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.block-time {
  font-size: 10px;
  opacity: 0.9;
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
}

.block-chip {
  font-size: 9px;
  padding: 1px 4px;
  background: rgba(255, 255, 255, 0.2);
  border-radius: 3px;
  display: inline-block;
  width: fit-content;
}

.block-priority {
  position: absolute;
  top: 4px;
  right: 20px;
  font-size: 9px;
  font-weight: 700;
  opacity: 0.8;
}

.drag-handle {
  position: absolute;
  right: 4px;
  top: 50%;
  transform: translateY(-50%);
  cursor: move;
  font-size: 12px;
  opacity: 0.5;
  user-select: none;
}

.drag-handle:hover {
  opacity: 1;
}

/* Legend */
.legend {
  padding: 8px 14px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  color: #666;
  font-size: 12px;
  border-top: 1px solid #eee;
  background: #fafafa;
  flex-shrink: 0;
}

.legend-dot {
  width: 10px;
  height: 10px;
  border-radius: 99px;
  display: inline-block;
  margin-right: 6px;
}

.legend-dot.ok { background: rgba(31, 119, 210, 0.75); }
.legend-dot.warn { background: rgba(246, 195, 67, 0.85); }
.legend-dot.err { background: rgba(239, 83, 80, 0.85); }
.legend-muted { color: #aaa; margin-left: auto; }
</style>
