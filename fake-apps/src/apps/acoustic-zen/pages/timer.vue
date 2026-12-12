<template>
  <section class="timer-page">
    <header class="page-header"><h1>Cooking Timer</h1><p>Precise control over every cooking step</p></header>
    <div class="presets">
      <button v-for="p in presetTimes" :key="p.min" class="preset-btn" @click="addTimer(p.min)">{{ p.label }}</button>
    </div>
    <div class="custom-timer">
      <input v-model.number="customMin" min="1" placeholder="Minutes" type="number">
      <button class="start-btn" @click="addTimer(customMin)">Start Timer</button>
    </div>
    <div class="active-timers">
      <div v-for="t in timers" :key="t.id" class="timer-card" :class="{ done: t.done }">
        <div class="timer-display">
          <svg class="timer-ring" viewBox="0 0 100 100">
            <circle
              cx="50"
              cy="50"
              fill="none"
              r="42"
              stroke="rgba(255,255,255,0.06)"
              stroke-width="6"
            />
            <circle
              cx="50"
              cy="50"
              fill="none"
              r="42"
              :stroke="t.done ? '#3dd49e' : '#e94560'"
              :stroke-dasharray="t.dash"
              stroke-linecap="round"
              stroke-width="6"
              transform="rotate(-90 50 50)"
            />
          </svg>
          <span class="timer-time">{{ t.display }}</span>
        </div>
        <div class="timer-info">
          <strong>{{ t.label }}</strong>
          <span>{{ t.done ? '⏰ Time\'s up!' : 'In progress...' }}</span>
        </div>
        <button class="timer-stop" @click="stopTimer(t.id)">
          <svg
            fill="none"
            height="18"
            stroke="currentColor"
            stroke-width="2"
            viewBox="0 0 24 24"
            width="18"
          ><rect
            height="16"
            rx="2"
            ry="2"
            width="16"
            x="4"
            y="4"
          /></svg>
        </button>
      </div>
    </div>
  </section>
</template>

<script setup>
  const presetTimes = [
    { min: 3, label: '3 min' },
    { min: 5, label: '5 min' },
    { min: 10, label: '10 min' },
    { min: 15, label: '15 min' },
    { min: 20, label: '20 min' },
    { min: 30, label: '30 min' },
  ]
  const customMin = ref(10)
  const timers = ref([])
  let timerId = 0

  function addTimer (minutes) {
    const totalSec = minutes * 60
    const circumference = 2 * Math.PI * 42
    const id = ++timerId
    timers.value.push({
      id, label: `${minutes} min`, totalSec, remainingSec: totalSec, done: false,
      dash: `${circumference} ${circumference}`,
      display: formatTime(totalSec),
    })
    const interval = setInterval(() => {
      const t = timers.value.find(x => x.id === id)
      if (!t || t.done) {
        clearInterval(interval); return
      }
      t.remainingSec--
      t.dash = `${(t.remainingSec / t.totalSec) * circumference} ${circumference}`
      t.display = formatTime(t.remainingSec)
      if (t.remainingSec <= 0) {
        t.done = true
        t.dash = `0 ${circumference}`
        t.display = '00:00'
        clearInterval(interval)
      }
    }, 1000)
  }

  function stopTimer (id) {
    timers.value = timers.value.filter(t => t.id !== id)
  }

  function formatTime (sec) {
    const m = Math.floor(sec / 60).toString().padStart(2, '0')
    const s = (sec % 60).toString().padStart(2, '0')
    return `${m}:${s}`
  }
</script>

<style scoped>
.timer-page { --bg: #1a1a2e; --card: rgba(30,30,60,0.9); --accent: #e94560; --text: #eaeaea; --text2: #8892b0; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.presets { display: grid; grid-template-columns: repeat(3,1fr); gap: 8px; margin-bottom: 12px; }
.preset-btn { padding: 10px; border-radius: 10px; border: 1px solid rgba(233,69,96,0.2); background: var(--card); color: var(--text); font-size: 13px; cursor: pointer; }
.preset-btn:hover { background: rgba(233,69,96,0.15); }
.custom-timer { display: flex; gap: 8px; margin-bottom: 16px; }
.custom-timer input { flex: 1; padding: 10px; border-radius: 10px; border: 1px solid rgba(233,69,96,0.2); background: var(--card); color: var(--text); font-size: 14px; }
.start-btn { padding: 10px 20px; border-radius: 10px; background: var(--accent); border: none; color: #fff; font-size: 14px; font-weight: 600; cursor: pointer; }
.active-timers { display: grid; gap: 10px; }
.timer-card { display: flex; gap: 14px; align-items: center; padding: 16px; border-radius: 14px; background: var(--card); border: 1px solid rgba(233,69,96,0.1); }
.timer-card.done { border-color: rgba(61,212,158,0.3); background: rgba(61,212,158,0.05); }
.timer-display { position: relative; width: 70px; height: 70px; }
.timer-ring { width: 70px; height: 70px; }
.timer-time { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 16px; font-weight: 700; }
.timer-info { flex: 1; }
.timer-info strong { display: block; font-size: 15px; }
.timer-info span { font-size: 12px; color: var(--text2); }
.timer-stop { background: none; border: none; color: var(--text2); cursor: pointer; padding: 8px; }
</style>
