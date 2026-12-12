<template>
  <section class="seat-workbench" data-testid="seat-seatmap">
    <div class="seat-canvas">
      <div class="screen-banner">SCREEN</div>
      <div class="row-head">
        <span />
        <span v-for="col in colsList" :key="`head-${col}`">{{ col }}</span>
      </div>
      <div v-for="row in rowsList" :key="row" class="seat-row">
        <span class="row-label">{{ rowLabel(row) }}</span>
        <button
          v-for="col in colsList"
          :key="`${row}-${col}`"
          class="seat-btn"
          :class="seatClass(getSeat(row, col))"
          :data-testid="seatTestId(getSeat(row, col))"
          :disabled="seatDisabled(getSeat(row, col))"
          type="button"
          @click="handleToggle(getSeat(row, col))"
        >
          {{ col }}
        </button>
      </div>
    </div>
  </section>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    rows: {
      type: Number,
      default: 0,
    },
    cols: {
      type: Number,
      default: 0,
    },
    seats: {
      type: Array,
      default: () => [],
    },
    selectedIds: {
      type: Array,
      default: () => [],
    },
  })

  const emit = defineEmits(['toggle'])

  const seatMap = computed(() => {
    const map = new Map()
    for (const seat of props.seats) {
      map.set(`${seat.row}-${seat.col}`, seat)
    }
    return map
  })

  const rowsList = computed(() => Array.from({ length: props.rows }, (_, index) => index + 1))
  const colsList = computed(() => Array.from({ length: props.cols }, (_, index) => index + 1))

  function getSeat (row, col) {
    return seatMap.value.get(`${row}-${col}`)
  }

  function handleToggle (seat) {
    if (!seat) return
    emit('toggle', seat)
  }

  function seatDisabled (seat) {
    return !seat || seat.status === 'sold'
  }

  function seatClass (seat) {
    if (!seat) return 'void'
    if (props.selectedIds.includes(seat.id)) return 'selected'
    if (seat.status === 'sold') return 'sold'
    if (seat.type === 'Premium') return 'premium'
    return 'available'
  }

  function rowLabel (row) {
    return String.fromCharCode(64 + row)
  }

  function seatTestId (seat) {
    return seat ? `seat-cell-${seat.label}` : ''
  }
</script>

<style scoped>
.seat-workbench {
  overflow-x: auto;
  overflow-y: hidden;
}

.seat-canvas {
  display: grid;
  gap: 12px;
  width: max-content;
  min-width: 100%;
  --seat-size: 44px;
}

.screen-banner {
  margin: 0 auto 8px;
  width: min(420px, 82%);
  text-align: center;
  padding: 12px 22px;
  border-radius: 999px;
  letter-spacing: 0.3em;
  font-size: 15px;
  color: rgba(255, 245, 230, 0.95);
  background: linear-gradient(180deg, rgba(255, 241, 223, 0.35), rgba(255, 241, 223, 0.1));
}

.row-head,
.seat-row {
  display: grid;
  grid-template-columns: 40px repeat(12, var(--seat-size));
  gap: 10px;
  align-items: center;
}

.row-head {
  color: rgba(255, 239, 218, 0.5);
  font-size: 13px;
}

.row-label {
  color: rgba(255, 240, 221, 0.78);
  font-size: 14px;
  font-weight: 600;
}

.seat-btn {
  width: var(--seat-size);
  height: var(--seat-size);
  border: none;
  border-radius: 12px;
  cursor: pointer;
  color: #fff5e4;
  font-size: 14px;
  font-weight: 600;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  min-width: 44px;
  min-height: 44px;
}

.seat-btn:hover:not(.sold):not(.void) {
  transform: scale(1.1);
  box-shadow: 0 6px 16px rgba(255, 210, 120, 0.35);
}

.seat-btn:active:not(.sold):not(.void) {
  transform: scale(0.95);
}

.available {
  background: #4a7ab8;
}

.available:hover:not(.sold):not(.void) {
  transform: scale(1.12);
  box-shadow: 0 8px 20px rgba(100, 160, 220, 0.45);
  background: #5a8acc;
}

.premium {
  background: linear-gradient(135deg, #d4a855, #a07830);
}

.premium:hover:not(.sold):not(.void) {
  transform: scale(1.12);
  box-shadow: 0 8px 20px rgba(210, 165, 80, 0.45);
}

.selected {
  background: linear-gradient(135deg, #ffb84d, #e86a20);
  color: #2a0d05;
  font-weight: 800;
  animation: seat-pop 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 0 0 4px rgba(255, 180, 80, 0.6), 0 6px 18px rgba(230, 110, 40, 0.5);
}

@keyframes seat-pop {
  0% { transform: scale(0.8); }
  50% { transform: scale(1.15); }
  100% { transform: scale(1); }
}

.sold {
  background: #473a40;
  color: rgba(255, 240, 221, 0.34);
  cursor: not-allowed;
}

.void {
  background: transparent;
  border: 1px dashed rgba(255, 240, 221, 0.1);
}

@media (max-width: 640px) {
  .seat-canvas {
    --seat-size: 32px;
  }

  .row-head,
  .seat-row {
    gap: 6px;
  }

  .seat-btn {
    min-width: 32px;
    min-height: 32px;
    font-size: 12px;
  }
}
</style>
