<template>
  <section class="strength-audit-page">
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
      <h1>Password Strength Detection</h1>
    </header>

    <section class="summary-stats">
      <div class="stat-card">
        <span class="stat-num">{{ stats.weak }}</span>
        <span class="stat-label">Weak</span>
        <div class="stat-bar"><div class="stat-fill weak" :style="{ width: stats.weakPct + '%' }" /></div>
      </div>
      <div class="stat-card">
        <span class="stat-num">{{ stats.medium }}</span>
        <span class="stat-label">Medium</span>
        <div class="stat-bar"><div class="stat-fill medium" :style="{ width: stats.mediumPct + '%' }" /></div>
      </div>
      <div class="stat-card">
        <span class="stat-num">{{ stats.strong }}</span>
        <span class="stat-label">Strong</span>
        <div class="stat-bar"><div class="stat-fill strong" :style="{ width: stats.strongPct + '%' }" /></div>
      </div>
    </section>

    <section class="score-input-section">
      <label class="field-label">Enter password to check strength</label>
      <div class="input-row">
        <input v-model="testPassword" class="field-input" placeholder="Enter password..." :type="showPassword ? 'text' : 'password'">
        <button class="toggle-btn" type="button" @click="showPassword = !showPassword">{{ showPassword ? 'Hide' : 'Show' }}</button>
      </div>
      <div v-if="passwordScore" class="score-result" :class="passwordScore.level">
        <div class="score-bar">
          <div class="score-fill" :style="{ width: passwordScore.percent + '%' }" />
        </div>
        <span class="score-text">{{ passwordScore.label }}</span>
        <ul class="score-tips">
          <li v-for="tip in passwordScore.tips" :key="tip" :class="tip.type">{{ tip.text }}</li>
        </ul>
      </div>
    </section>

    <section class="password-list">
      <h3>Password Strength by Account</h3>
      <div v-for="p in passwords" :key="p.id" class="password-row">
        <div class="password-info">
          <strong>{{ p.title }}</strong>
          <small>{{ p.group }}</small>
        </div>
        <div class="password-strength" :class="p.level">
          <div class="strength-dot" />
          <span>{{ p.label }}</span>
        </div>
      </div>
    </section>
  </section>
</template>

<script setup>
  const router = useRouter()

  const showPassword = ref(false)
  const testPassword = ref('')

  const stats = ref({ weak: 3, medium: 4, strong: 8, weakPct: 20, mediumPct: 27, strongPct: 53 })

  const passwords = ref([
    { id: 1, title: 'Apple Account', group: 'Personal', level: 'strong', label: 'Strong' },
    { id: 2, title: 'Gaming Console', group: 'Personal', level: 'medium', label: 'Medium' },
    { id: 3, title: 'Main Bank Card', group: 'Finance', level: 'strong', label: 'Strong' },
    { id: 4, title: 'Company Login', group: 'Work', level: 'weak', label: 'Weak' },
    { id: 5, title: 'Production Environment', group: 'Work', level: 'medium', label: 'Medium' },
  ])

  const passwordScore = computed(() => {
    const pw = testPassword.value
    if (!pw) return null
    let score = 0
    const tips = []
    if (pw.length >= 8) {
      score += 20; tips.push({ text: 'Length is sufficient', type: 'pass' })
    } else {
      tips.push({ text: 'Length must be at least 8 characters', type: 'fail' })
    }
    if (/[A-Z]/.test(pw)) {
      score += 20; tips.push({ text: 'Contains uppercase letters', type: 'pass' })
    } else {
      tips.push({ text: 'Missing uppercase letters', type: 'fail' })
    }
    if (/[a-z]/.test(pw)) {
      score += 20; tips.push({ text: 'Contains lowercase letters', type: 'pass' })
    } else {
      tips.push({ text: 'Missing lowercase letters', type: 'fail' })
    }
    if (/\d/.test(pw)) {
      score += 20; tips.push({ text: 'Contains numbers', type: 'pass' })
    } else {
      tips.push({ text: 'Missing numbers', type: 'fail' })
    }
    if (/[^A-Za-z0-9]/.test(pw)) {
      score += 20; tips.push({ text: 'Contains symbols', type: 'pass' })
    } else {
      tips.push({ text: 'Missing special symbols', type: 'fail' })
    }

    let level = 'weak'
    let label = 'Weak'
    if (score >= 80) {
      level = 'strong'; label = 'Strong'
    } else if (score >= 40) {
      level = 'medium'; label = 'Medium'
    }
    return { percent: score, level, label, tips }
  })
</script>

<style scoped>
.strength-audit-page { min-height: calc(100vh - 24px); padding: 18px; padding-bottom: 80px; background: linear-gradient(180deg, #070d1a 0%, #0c1526 48%, #e2e8ee 48%, #edf1f5 100%); color: #e4ecf7; }
.page-header { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.back-btn { background: none; border: none; cursor: pointer; color: #c9973a; }
.page-header h1 { margin: 0; font-size: 20px; }

.summary-stats { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-bottom: 20px; }
.stat-card { background: rgba(10,18,32,0.9); border-radius: 14px; padding: 16px; text-align: center; border: 1px solid rgba(201,151,58,0.15); }
.stat-num { display: block; font-size: 28px; font-weight: 700; }
.stat-label { font-size: 12px; color: #7a90a8; }
.stat-bar { height: 4px; background: rgba(255,255,255,0.1); border-radius: 2px; margin-top: 8px; overflow: hidden; }
.stat-fill { height: 100%; border-radius: 2px; }
.stat-fill.weak { background: #d45050; }
.stat-fill.medium { background: #c9973a; }
.stat-fill.strong { background: #1aab6e; }

.score-input-section { background: rgba(10,18,32,0.9); border-radius: 14px; padding: 16px; margin-bottom: 16px; border: 1px solid rgba(201,151,58,0.15); }
.field-label { font-size: 13px; color: #7a90a8; margin-bottom: 8px; display: block; }
.input-row { display: flex; gap: 8px; }
.field-input { flex: 1; border: 1.5px solid rgba(201,151,58,0.2); border-radius: 10px; padding: 12px; background: rgba(7,13,26,0.8); color: #e4ecf7; font-size: 14px; }
.toggle-btn { background: rgba(201,151,58,0.1); border: 1px solid rgba(201,151,58,0.2); color: #e8b95c; border-radius: 10px; padding: 8px 12px; cursor: pointer; }

.score-result { margin-top: 12px; padding: 12px; border-radius: 10px; }
.score-result.strong { background: rgba(26,171,110,0.1); border: 1px solid rgba(26,171,110,0.2); }
.score-result.medium { background: rgba(201,151,58,0.1); border: 1px solid rgba(201,151,58,0.2); }
.score-result.weak { background: rgba(212,80,80,0.1); border: 1px solid rgba(212,80,80,0.2); }
.score-bar { height: 6px; background: rgba(255,255,255,0.1); border-radius: 3px; overflow: hidden; margin-bottom: 8px; }
.score-fill { height: 100%; border-radius: 3px; }
.score-result.strong .score-fill { background: #1aab6e; }
.score-result.medium .score-fill { background: #c9973a; }
.score-result.weak .score-fill { background: #d45050; }
.score-text { font-weight: 700; font-size: 14px; }
.score-tips { list-style: none; padding: 8px 0 0; margin: 0; }
.score-tips li { font-size: 12px; padding: 3px 0; }
.score-tips li.pass { color: #3dd49e; }
.score-tips li.fail { color: #ffb3b3; }

.password-list { background: rgba(10,18,32,0.9); border-radius: 14px; padding: 16px; border: 1px solid rgba(201,151,58,0.15); }
.password-list h3 { margin: 0 0 12px; }
.password-row { display: flex; justify-content: space-between; align-items: center; padding: 10px 0; border-bottom: 1px solid rgba(201,151,58,0.08); }
.password-info { display: flex; flex-direction: column; }
.password-info strong { font-size: 14px; }
.password-info small { color: #7a90a8; font-size: 11px; }
.password-strength { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; }
.strength-dot { width: 8px; height: 8px; border-radius: 50%; }
.password-strength.strong .strength-dot { background: #1aab6e; }
.password-strength.medium .strength-dot { background: #c9973a; }
.password-strength.weak .strength-dot { background: #d45050; }
.password-strength.strong { color: #3dd49e; }
.password-strength.medium { color: #e8b95c; }
.password-strength.weak { color: #ffb3b3; }
</style>
