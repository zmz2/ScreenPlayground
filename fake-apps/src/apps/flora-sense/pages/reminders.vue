<template>
  <section class="reminders-page" data-testid="flora-reminders-page">
    <header class="page-header">
      <h1>Care Reminders</h1>
      <p>Smart reminders, never miss a care session</p>
    </header>

    <div class="summary-row">
      <div class="sum-card sum-today">
        <span class="sum-num">{{ todayCount }}</span>
        <span class="sum-label">Today's Todo</span>
      </div>
      <div class="sum-card sum-week">
        <span class="sum-num">{{ weekCount }}</span>
        <span class="sum-label">This Week's Plan</span>
      </div>
      <div class="sum-card sum-overdue">
        <span class="sum-num">{{ overdueCount }}</span>
        <span class="sum-label">Overdue</span>
      </div>
    </div>

    <div class="filter-bar">
      <button
        v-for="f in filters"
        :key="f.value"
        class="filter-btn"
        :class="{ active: activeFilter === f.value }"
        @click="activeFilter = f.value"
      >{{ f.label }}</button>
    </div>

    <div class="reminder-list">
      <article v-for="r in filteredReminders" :key="r.id" class="reminder-card" :class="{ overdue: r.overdue }">
        <div class="reminder-icon" :style="{ background: r.color }">{{ r.emoji }}</div>
        <div class="reminder-info">
          <div class="reminder-top">
            <strong>{{ r.plantName }}</strong>
            <span class="reminder-type">{{ r.typeLabel }}</span>
          </div>
          <p class="reminder-time">Next: {{ r.nextTime }}</p>
          <p v-if="r.overdue" class="reminder-overdue">⚠️ Overdue by {{ r.overdueDays }} days</p>
        </div>
        <button class="done-btn" data-testid="flora-reminder-done" @click="markDone(r.id)">Done</button>
      </article>
    </div>

    <button class="fab-btn" @click="showAdd = true">
      <svg
        fill="none"
        height="24"
        stroke="currentColor"
        stroke-width="2"
        viewBox="0 0 24 24"
        width="24"
      ><line x1="12" x2="12" y1="5" y2="19" /><line x1="5" x2="19" y1="12" y2="12" /></svg>
    </button>

    <div v-if="showAdd" class="modal-overlay" @click.self="showAdd = false">
      <div class="modal">
        <h2>Add Care Reminder</h2>
        <label>Plant Name <input v-model="newReminder.plant" placeholder="e.g.: Pothos" type="text"></label>
        <label>Reminder Type
          <select v-model="newReminder.type">
            <option value="water">Watering</option>
            <option value="fertilize">Fertilizing</option>
            <option value="prune">Pruning</option>
            <option value="repot">Repotting</option>
          </select>
        </label>
        <label>Interval (days) <input v-model.number="newReminder.interval" min="1" type="number"></label>
        <div class="modal-actions">
          <button class="btn-cancel" @click="showAdd = false">Cancel</button>
          <button class="btn-confirm" @click="addReminder">Add</button>
        </div>
      </div>
    </div>

    <FloraBottomNav />
  </section>
</template>

<script setup>
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import FloraBottomNav from '@/apps/flora-sense/components/FloraBottomNav.vue'
  import { useFloraSenseStore } from '@/apps/flora-sense/stores/floraSense'
  const router = useRouter()
  const store = useFloraSenseStore()
  const filters = [{ value: 'all', label: 'All' }, { value: 'water', label: 'Watering' }, { value: 'fertilize', label: 'Fertilizing' }, { value: 'prune', label: 'Pruning' }]
  const activeFilter = ref('all')
  const showAdd = ref(false)
  const newReminder = reactive({ plant: '', type: 'water', interval: 7 })
  const reminders = ref([
    { id: 1, plantName: 'Fiddle Leaf Fig', typeLabel: 'Watering', type: 'water', emoji: '💧', color: 'rgba(52,152,219,0.15)', nextTime: 'Today', overdue: false },
    { id: 2, plantName: 'Pothos', typeLabel: 'Fertilizing', type: 'fertilize', emoji: '🌱', color: 'rgba(46,204,113,0.15)', nextTime: 'Tomorrow', overdue: false },
    { id: 3, plantName: 'Monstera', typeLabel: 'Watering', type: 'water', emoji: '💧', color: 'rgba(52,152,219,0.15)', nextTime: '3 days ago', overdue: true, overdueDays: 3 },
    { id: 4, plantName: 'Succulent', typeLabel: 'Pruning', type: 'prune', emoji: '✂️', color: 'rgba(231,76,60,0.15)', nextTime: 'Day after tomorrow', overdue: false },
    { id: 5, plantName: 'Snake Plant', typeLabel: 'Watering', type: 'water', emoji: '💧', color: 'rgba(52,152,219,0.15)', nextTime: 'Today', overdue: false },
  ])

  onMounted(() => {
    store.markRemindersViewed()
  })

  const todayCount = computed(() => reminders.value.filter(r => r.nextTime === 'Today').length)
  const weekCount = computed(() => reminders.value.length)
  const overdueCount = computed(() => reminders.value.filter(r => r.overdue).length)

  const filteredReminders = computed(() => {
    if (activeFilter.value === 'all') return reminders.value
    return reminders.value.filter(r => r.type === activeFilter.value)
  })

  function markDone (id) {
    reminders.value = reminders.value.filter(r => r.id !== id)
    store.markReminderDone(id)
  }

  function addReminder () {
    if (!newReminder.plant.trim()) return
    const typeMap = { water: { label: 'Watering', emoji: '💧', color: 'rgba(52,152,219,0.15)' }, fertilize: { label: 'Fertilizing', emoji: '🌱', color: 'rgba(46,204,113,0.15)' }, prune: { label: 'Pruning', emoji: '✂️', color: 'rgba(231,76,60,0.15)' }, repot: { label: 'Repotting', emoji: '🪴', color: 'rgba(243,156,18,0.15)' } }
    const t = typeMap[newReminder.type]
    reminders.value.push({ id: Date.now(), plantName: newReminder.plant, typeLabel: t.label, type: newReminder.type, emoji: t.emoji, color: t.color, nextTime: `In ${newReminder.interval} days`, overdue: false })
    newReminder.plant = ''
    showAdd.value = false
  }
</script>

<style scoped>
.reminders-page { --bg: #0a1a0f; --card: rgba(15,30,20,0.9); --green: #2ecc71; --red: #e74c3c; --text: #e4ecf7; --text2: #7a90a8; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.summary-row { display: grid; grid-template-columns: repeat(3,1fr); gap: 10px; margin-bottom: 14px; }
.sum-card { border-radius: 12px; padding: 14px; text-align: center; }
.sum-today { background: rgba(46,204,113,0.12); border: 1px solid rgba(46,204,113,0.2); }
.sum-week { background: rgba(52,152,219,0.12); border: 1px solid rgba(52,152,219,0.2); }
.sum-overdue { background: rgba(231,76,60,0.12); border: 1px solid rgba(231,76,60,0.2); }
.sum-num { display: block; font-size: 24px; font-weight: 800; }
.sum-today .sum-num { color: var(--green); }
.sum-week .sum-num { color: #3498db; }
.sum-overdue .sum-num { color: var(--red); }
.sum-label { font-size: 11px; color: var(--text2); }
.filter-bar { display: flex; gap: 8px; margin-bottom: 14px; overflow-x: auto; }
.filter-btn { padding: 6px 14px; border-radius: 999px; border: 1px solid rgba(46,204,113,0.15); background: transparent; color: var(--text2); font-size: 12px; cursor: pointer; white-space: nowrap; }
.filter-btn.active { background: rgba(46,204,113,0.15); border-color: rgba(46,204,113,0.3); color: var(--green); }
.reminder-list { display: grid; gap: 10px; }
.reminder-card { display: flex; gap: 12px; align-items: center; padding: 14px; border-radius: 14px; background: var(--card); border: 1px solid rgba(46,204,113,0.08); }
.reminder-card.overdue { border-color: rgba(231,76,60,0.3); background: rgba(231,76,60,0.05); }
.reminder-icon { width: 44px; height: 44px; border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 22px; flex-shrink: 0; }
.reminder-info { flex: 1; }
.reminder-top { display: flex; gap: 8px; align-items: center; }
.reminder-top strong { font-size: 14px; }
.reminder-type { font-size: 11px; padding: 2px 6px; border-radius: 6px; background: rgba(46,204,113,0.1); color: var(--green); }
.reminder-time { margin: 4px 0 0; font-size: 12px; color: var(--text2); }
.reminder-overdue { margin: 4px 0 0; font-size: 12px; color: var(--red); }
.done-btn { padding: 6px 12px; border-radius: 8px; background: rgba(46,204,113,0.15); border: 1px solid rgba(46,204,113,0.3); color: var(--green); font-size: 12px; cursor: pointer; font-weight: 600; }
.fab-btn { position: fixed; bottom: 80px; right: 20px; width: 56px; height: 56px; border-radius: 50%; background: var(--green); border: none; color: #fff; display: flex; align-items: center; justify-content: center; cursor: pointer; box-shadow: 0 4px 16px rgba(46,204,113,0.4); }
.modal-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.6); display: flex; align-items: center; justify-content: center; z-index: 1000; }
.modal { background: var(--card); border: 1px solid rgba(46,204,113,0.2); border-radius: 16px; padding: 24px; width: 90%; max-width: 400px; color: var(--text); }
.modal h2 { margin: 0 0 16px; font-size: 18px; }
.modal label { display: grid; gap: 6px; margin-bottom: 12px; font-size: 12px; color: var(--text2); }
.modal input, .modal select { width: 100%; padding: 10px; border-radius: 10px; border: 1px solid rgba(46,204,113,0.2); background: rgba(10,26,15,0.8); color: var(--text); font-size: 14px; }
.modal-actions { display: flex; gap: 10px; justify-content: flex-end; margin-top: 16px; }
.btn-cancel { padding: 8px 16px; border-radius: 10px; background: transparent; border: 1px solid rgba(46,204,113,0.2); color: var(--text2); cursor: pointer; }
.btn-confirm { padding: 8px 16px; border-radius: 10px; background: rgba(46,204,113,0.2); border: 1px solid rgba(46,204,113,0.3); color: var(--green); cursor: pointer; font-weight: 600; }
</style>
