<template>
  <section class="calendar-page" data-testid="flora-calendar-page">
    <header class="page-header">
      <button class="back-btn" type="button" @click="router.back()">
        <svg
          fill="none"
          height="20"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
          width="20"
        ><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
      </button>
      <h1>Care Calendar</h1>
      <button class="month-nav-btn" type="button" @click="changeMonth(-1)">◀</button>
      <span class="month-label">{{ monthLabel }}</span>
      <button class="month-nav-btn" type="button" @click="changeMonth(1)">▶</button>
    </header>

    <div class="calendar-grid">
      <div v-for="day in weekDays" :key="day" class="week-day">{{ day }}</div>
      <div
        v-for="(day, i) in calendarDays"
        :key="i"
        class="day-cell"
        :class="{ today: day.isToday, hasEvent: day.events.length > 0 }"
        @click="selectDay(day)"
      >
        <span class="day-num">{{ day.day }}</span>
        <div v-if="day.events.length > 0" class="day-events">
          <span v-for="e in day.events.slice(0, 2)" :key="e.type" class="event-dot" :class="e.type" />
        </div>
      </div>
    </div>

    <section v-if="selectedDay" class="events-panel">
      <h3>{{ selectedDay.month }}/{{ selectedDay.day }}</h3>
      <ul v-if="selectedDay.events.length > 0" class="events-list">
        <li v-for="e in selectedDay.events" :key="e.id" class="event-item">
          <span class="event-icon">{{ eventIcon(e.type) }}</span>
          <div class="event-info">
            <strong>{{ e.plantName }}</strong>
            <small>{{ e.desc }}</small>
          </div>
        </li>
      </ul>
      <p v-else class="empty-event">No care tasks for today</p>
    </section>

    <FloraBottomNav />
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import FloraBottomNav from '@/apps/flora-sense/components/FloraBottomNav.vue'
  import { useFloraSenseStore } from '@/apps/flora-sense/stores/floraSense'
  const router = useRouter()
  const store = useFloraSenseStore()

  const currentDate = ref(new Date())
  const selectedDay = ref(null)

  onMounted(() => {
    store.markCalendarViewed()
  })

  const weekDays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

  const monthLabel = computed(() => {
    const y = currentDate.value.getFullYear()
    const m = currentDate.value.getMonth() + 1
    return `${m}/${y}`
  })

  const calendarDays = computed(() => {
    const year = currentDate.value.getFullYear()
    const month = currentDate.value.getMonth()
    const firstDay = new Date(year, month, 1)
    const lastDay = new Date(year, month + 1, 0)
    const startOffset = firstDay.getDay()
    const daysInMonth = lastDay.getDate()
    const today = new Date()
    const days = []

    for (let i = 0; i < startOffset; i++) {
      days.push({ day: '', events: [], isToday: false })
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const isToday = d === today.getDate() && month === today.getMonth() && year === today.getFullYear()
      days.push({ day: d, events: generateEvents(d, month + 1), month: month + 1, isToday })
    }
    return days
  })

  function generateEvents (day, month) {
    const events = []
    if ((day + month) % 5 === 0) events.push({ id: 1, type: 'water', plantName: 'Monstera', desc: 'Watering' })
    if ((day + month) % 7 === 0) events.push({ id: 2, type: 'fertilize', plantName: 'Fiddle Leaf Fig', desc: 'Fertilizing' })
    if ((day + month) % 10 === 0) events.push({ id: 3, type: 'prune', plantName: 'Pothos', desc: 'Pruning' })
    return events
  }

  function eventIcon (type) {
    return { water: '💧', fertilize: '🌱', prune: '✂️', repot: '🪴' }[type] || '📅'
  }

  function changeMonth (delta) {
    currentDate.value = new Date(currentDate.value.getFullYear(), currentDate.value.getMonth() + delta, 1)
  }

  function selectDay (day) {
    selectedDay.value = day
    store.selectCalendarDay(day)
  }
</script>

<style scoped>
.calendar-page { min-height: calc(100vh - 24px); padding: 18px; padding-bottom: 80px; background: radial-gradient(ellipse 80% 40% at 20% 5%, rgba(125,217,158,0.2) 0%, transparent 50%), #f8faf6; color: #1a3d2a; }
.page-header { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; flex-wrap: wrap; }
.back-btn { background: none; border: none; cursor: pointer; color: #2d6a4f; }
.page-header h1 { margin: 0; font-size: 20px; flex: 1; }
.month-nav-btn { background: none; border: 1px solid rgba(82,183,136,0.3); border-radius: 8px; padding: 4px 10px; cursor: pointer; color: #2d6a4f; }
.month-label { font-weight: 600; font-size: 14px; }

.calendar-grid { display: grid; grid-template-columns: repeat(7, 1fr); gap: 6px; margin-bottom: 20px; }
.week-day { text-align: center; font-size: 12px; color: rgba(45,106,79,0.5); padding: 8px 0; }
.day-cell { aspect-ratio: 1; border-radius: 12px; background: #fff; border: 1px solid rgba(122,210,158,0.15); display: flex; flex-direction: column; align-items: center; justify-content: center; cursor: pointer; min-height: 60px; }
.day-cell.today { background: rgba(125,217,158,0.2); border-color: rgba(82,183,136,0.4); }
.day-cell.hasEvent { border-color: rgba(64,145,108,0.3); }
.day-num { font-size: 14px; font-weight: 500; }
.day-events { display: flex; gap: 3px; margin-top: 4px; }
.event-dot { width: 6px; height: 6px; border-radius: 50%; }
.event-dot.water { background: #5dade2; }
.event-dot.fertilize { background: #40916c; }
.event-dot.prune { background: #e85d3b; }

.events-panel { background: #fff; border-radius: 16px; padding: 16px; }
.events-panel h3 { margin: 0 0 12px; }
.events-list { list-style: none; padding: 0; margin: 0; }
.event-item { display: flex; align-items: center; gap: 10px; padding: 10px 0; border-bottom: 1px solid rgba(122,210,158,0.15); }
.event-info { display: flex; flex-direction: column; }
.event-info strong { font-size: 14px; }
.event-info small { color: rgba(45,106,79,0.6); }
.empty-event { text-align: center; color: rgba(45,106,79,0.5); padding: 20px 0; }
</style>
