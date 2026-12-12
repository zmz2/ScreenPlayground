<template>
  <v-card class="heat-card" elevation="0">
    <div class="card-head">
      <div>
        <div class="kicker">Conflict Heatmap Matrix</div>
        <h2 class="title">Berth x Time Slot</h2>
      </div>
      <div class="head-actions">
        <v-tooltip location="top" text="Conflict score = high×3 + medium×2 + low×1, higher score means the area is more congested">
          <template #activator="{ props }">
            <v-chip v-bind="props" color="secondary" size="x-small" variant="outlined">Score Legend</v-chip>
          </template>
        </v-tooltip>
        <v-chip :color="highCount ? 'error' : 'secondary'" size="small" variant="tonal">High Risk {{ highCount }}</v-chip>
        <v-chip :color="medCount ? 'warning' : 'secondary'" size="small" variant="tonal">Warning {{ medCount }}</v-chip>
      </div>
    </div>

    <div class="heat-wrap">
      <div class="heat-grid mono" :style="{ gridTemplateColumns: `160px repeat(${matrix.slots}, 1fr)` }">
        <div class="cell head left">Berth</div>
        <div v-for="s in slotHeaders" :key="s.slot" class="cell head">{{ s.label }}</div>

        <template v-for="row in matrix.rows" :key="row.berthId">
          <button class="cell left row-label" :class="{ active: store.selected.berthId === row.berthId }" type="button" @click="store.selectBerth(row.berthId)">
            <div class="mono code">{{ row.berthId }}</div>
            <div class="label">{{ row.berthLabel }}</div>
          </button>
          <button
            v-for="cell in row.cells"
            :key="`${row.berthId}-${cell.slot}`"
            class="cell slot"
            :class="cellClass(cell)"
            :title="cellTitle(row, cell)"
            type="button"
            @click="selectCell(row.berthId, cell.startMs)"
          >
            <span class="score">{{ cell.score ? cell.score : '' }}</span>
          </button>
        </template>
      </div>

      <div class="legend mono">
        <span class="chip low">Low</span>
        <span class="chip med">Med</span>
        <span class="chip high">High</span>
        <span class="muted">Click a cell to locate the corresponding berth and time slot</span>
      </div>

      <div class="conflict-list">
        <div class="list-head">
          <div class="text-subtitle-2 font-weight-bold">Conflict List</div>
          <div class="muted mono">{{ store.conflicts.length }} items</div>
        </div>
        <v-table density="compact">
          <thead>
            <tr>
              <th>Level</th>
              <th>Berth</th>
              <th>Time Window</th>
              <th>Description</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="c in topConflicts" :key="c.id">
              <td>
                <v-chip :color="sevColor(c.severity)" size="x-small" variant="tonal">{{ sevLabel(c.severity) }}</v-chip>
              </td>
              <td class="mono">{{ c.berthId }}</td>
              <td class="mono">{{ hm(c.startMs) }}-{{ hm(c.endMs) }}</td>
              <td class="muted">{{ c.note }}</td>
            </tr>
            <tr v-if="topConflicts.length === 0">
              <td class="muted" colspan="4">No conflicts detected in current window.</td>
            </tr>
          </tbody>
        </v-table>
      </div>
    </div>
  </v-card>
</template>

<script setup>
  import { computed } from 'vue'
  import { formatHm } from '@/apps/port-scheduler/services/scheduler'
  import { usePortSchedulerStore } from '@/apps/port-scheduler/stores/portScheduler'

  const store = usePortSchedulerStore()

  const matrix = computed(() => store.heatMatrix)

  const slotHeaders = computed(() => {
    const m = matrix.value
    const list = []
    for (let i = 0; i < m.slots; i += 1) {
      const ts = m.startMs + i * m.slotMinutes * 60 * 1000
      list.push({ slot: i, label: formatHm(ts) })
    }
    return list
  })

  const highCount = computed(() => store.conflicts.filter(c => c.severity === 'high').length)
  const medCount = computed(() => store.conflicts.filter(c => c.severity === 'medium').length)

  const topConflicts = computed(() => store.conflicts
    .slice()
    .sort((a, b) => {
      const sa = a.severity === 'high' ? 2 : (a.severity === 'medium' ? 1 : 0)
      const sb = b.severity === 'high' ? 2 : (b.severity === 'medium' ? 1 : 0)
      if (sb !== sa) return sb - sa
      return (a.startMs ?? 0) - (b.startMs ?? 0)
    })
    .slice(0, 8))

  function sevLabel (sev) {
    if (sev === 'high') return 'High Risk'
    if (sev === 'medium') return 'Warning'
    return 'Low'
  }

  function sevColor (sev) {
    if (sev === 'high') return 'error'
    if (sev === 'medium') return 'warning'
    return 'secondary'
  }

  function hm (ts) {
    return formatHm(ts)
  }

  function cellClass (cell) {
    if (!cell.score) return 'lvl0'
    if (cell.score >= 8) return 'lvl3'
    if (cell.score >= 4) return 'lvl2'
    return 'lvl1'
  }

  function cellTitle (row, cell) {
    const parts = [`${row.berthId}`, `${formatHm(cell.startMs)}-${formatHm(cell.endMs)}`]
    if (cell.score) {
      parts.push(`score=${cell.score} high=${cell.high} med=${cell.medium} low=${cell.low}`)
    } else {
      parts.push('No Conflict')
    }
    return parts.join(' · ')
  }

  function selectCell (berthId, focusMs) {
    store.selected.berthId = berthId
    store.selected.focusTimeMs = focusMs
    store.toast('Located to heatmap cell', 'info')
  }
</script>

<style scoped>
.heat-card {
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

.title {
  margin: 4px 0 0;
  font-size: 16px;
  font-weight: 800;
  letter-spacing: 0.01em;
  color: rgba(255, 255, 255, 0.94);
}

.head-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.heat-wrap {
  padding: 0 0 12px;
}

.heat-grid {
  display: grid;
  gap: 1px;
  background: rgba(255, 255, 255, 0.12);
}

.cell {
  min-height: 44px;
  min-width: 44px;
  background: rgba(0, 0, 0, 0.25);
  color: rgba(255, 255, 255, 0.86);
  border: 0;
  text-align: center;
  display: flex;
  align-items: center;
  justify-content: center;
  /* Elder: Larger touch target */
  cursor: pointer;
}

.head {
  background: rgba(255, 255, 255, 0.06);
  color: rgba(255, 255, 255, 0.66);
  font-size: 12px;
}

.left {
  justify-content: flex-start;
  padding: 0 10px;
  text-align: left;
}

.row-label {
  cursor: pointer;
}

.row-label.active {
  background: rgba(31, 119, 210, 0.16);
}

.code {
  font-weight: 900;
  letter-spacing: 0.06em;
}

.label {
  margin-left: 8px;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.68);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.slot {
  cursor: pointer;
  position: relative;
  transition: transform 90ms ease, filter 120ms ease;
}

.slot:hover {
  transform: translateY(-1px);
  filter: saturate(1.2);
}

.score {
  font-weight: 900;
  letter-spacing: 0.02em;
  font-size: 12px;
  opacity: 0.9;
}

.lvl0 {
  background: rgba(0, 0, 0, 0.18);
}

.lvl1 {
  background: linear-gradient(180deg, rgba(31, 119, 210, 0.20), rgba(0, 0, 0, 0.22));
}

.lvl2 {
  background: linear-gradient(180deg, rgba(246, 195, 67, 0.20), rgba(0, 0, 0, 0.22));
  box-shadow: inset 0 0 0 1px rgba(246, 195, 67, 0.25);
}

.lvl3 {
  background: linear-gradient(180deg, rgba(239, 83, 80, 0.24), rgba(0, 0, 0, 0.22));
  box-shadow: inset 0 0 0 1px rgba(239, 83, 80, 0.28);
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}

.legend {
  padding: 10px 14px;
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
  border-top: 1px solid rgba(255, 255, 255, 0.12);
}

.chip {
  font-size: 12px;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid rgba(255, 255, 255, 0.12);
}

.low {
  background: rgba(31, 119, 210, 0.14);
}
.med {
  background: rgba(246, 195, 67, 0.14);
}
.high {
  background: rgba(239, 83, 80, 0.14);
}

.muted {
  color: rgba(255, 255, 255, 0.6);
}

.conflict-list {
  margin: 12px 14px 0;
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 12px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.04);
}

.list-head {
  padding: 10px 12px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid rgba(255, 255, 255, 0.12);
}
</style>
