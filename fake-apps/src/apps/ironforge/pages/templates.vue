<template>
  <section class="templates-page">
    <header class="templates-header">
      <button class="icon-btn" type="button" @click="goBack">
        <svg
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2.5"
          viewBox="0 0 24 24"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>
      <div class="header-center">
        <h1>Training Plan Templates</h1>
        <p class="subline">Select a preset template to start training quickly</p>
      </div>
      <button class="icon-btn" type="button" @click="goProjects">
        <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m0 0l-7 7-7-7m14-3V5a2 2 0 00-2-2h-3" />
        </svg>
      </button>
    </header>

    <section class="category-tabs">
      <button
        v-for="cat in categories"
        :key="cat.id"
        class="tab-btn"
        :class="{ active: activeCategory === cat.id }"
        type="button"
        @click="activeCategory = cat.id"
      >
        {{ cat.label }}
      </button>
    </section>

    <section class="template-list" data-testid="ironforge-template-list">
      <article
        v-for="template in filteredTemplates"
        :key="template.id"
        class="template-card"
        :data-testid="`ironforge-template-card-${template.id}`"
      >
        <div class="template-head">
          <div class="template-info">
            <h2>{{ template.name }}</h2>
            <p>{{ template.description }}</p>
          </div>
          <span class="duration-badge">{{ template.duration }} min</span>
        </div>

        <div class="exercise-list">
          <div v-for="(ex, idx) in template.exercises" :key="ex.id" class="exercise-row">
            <span class="exercise-num">{{ idx + 1 }}</span>
            <span class="exercise-name">{{ ex.name }}</span>
            <span class="exercise-detail">{{ ex.sets }} sets × {{ ex.reps }}</span>
            <span v-if="ex.note" class="exercise-note">{{ ex.note }}</span>
          </div>
        </div>

        <div class="template-actions">
          <button
            class="primary-btn"
            :data-testid="`ironforge-apply-template-${template.id}`"
            :disabled="applyingId === template.id"
            type="button"
            @click="applyTemplateAction(template.id)"
          >
            <span v-if="applyingId === template.id" class="btn-spinner" />
            {{ applyingId === template.id ? 'Applying...' : 'Use This Template' }}
          </button>
        </div>
      </article>

      <div v-if="filteredTemplates.length === 0" class="empty-state">
        <h3>No templates in this category</h3>
        <p>Try another category</p>
      </div>
    </section>

    <IronforgeBottomNav />

    <div v-if="toastText" class="ironforge-toast">{{ toastText }}</div>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import IronforgeBottomNav from '@/apps/ironforge/components/IronforgeBottomNav.vue'
  import { applyTemplate, fetchTemplates } from '@/apps/ironforge/services/mockApi'
  import { useIronforgeStore } from '@/apps/ironforge/stores/ironforge'

  const router = useRouter()
  const store = useIronforgeStore()

  const templates = ref([])
  const activeCategory = ref('all')
  const applyingId = ref(null)

  const categories = [
    { id: 'all', label: 'All' },
    { id: 'push-pull-legs', label: 'Push Pull Legs' },
    { id: 'full-body', label: 'Full Body' },
    { id: 'upper-lower', label: 'Upper/Lower' },
  ]

  const filteredTemplates = computed(() => {
    if (activeCategory.value === 'all') return templates.value
    return templates.value.filter(t => t.category === activeCategory.value)
  })

  const toastText = ref('')
  let toastTimer = null
  function showToast (message) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, 2500)
  }

  onMounted(async () => {
    await store.bootstrap()
    const res = await fetchTemplates()
    templates.value = res.templates || []
  })

  async function applyTemplateAction (templateId) {
    if (applyingId.value) return
    applyingId.value = templateId
    try {
      const res = await applyTemplate(templateId)
      if (res.ok) {
        showToast(`Template loaded: ${res.template.name}`)
      } else {
        showToast(res.error || 'Failed to apply')
      }
    } finally {
      applyingId.value = null
    }
  }

  function goBack () {
    router.push('/apps/ironforge')
  }

  function goProjects () {
    router.push('/apps/ironforge')
  }
</script>

<style scoped>
.templates-page {
  --bg: #080c14;
  --bg-card: #0d1520;
  --ink: #f0f4ff;
  --ink-secondary: #c8d4e8;
  --line: rgba(61, 123, 191, 0.1);
  --brand-ember: #c94000;
  --brand-flame: #e85a1b;
  --brand-glow: #ffb380;
  --brand-spark: #ff7a3d;
  --brand-steel: #3d7bbf;
  --brand-steel-light: #6ab0f0;
  --text-secondary: #8a9bbf;
  --text-muted: #5a6a8a;
  --font-numeric: 'SF Mono', 'Roboto Mono', 'Consolas', monospace;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;
  --shadow-card: 0 4px 20px rgba(0, 0, 0, 0.5), 0 2px 8px rgba(61, 123, 191, 0.06);
  --shadow-card-hover: 0 8px 32px rgba(0, 0, 0, 0.6), 0 4px 16px rgba(232, 90, 27, 0.15);
  min-height: calc(100vh - 24px);
  padding: 18px;
  padding-bottom: 80px;
  color: var(--ink);
  background: var(--bg);
  background-image:
    radial-gradient(ellipse at 20% 0%, rgba(61, 123, 191, 0.08) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 100%, rgba(232, 90, 27, 0.06) 0%, transparent 50%);
  font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.templates-header {
  background: linear-gradient(160deg, #0a0f1a 0%, #0d1520 40%, #0a1018 100%);
  border: 1px solid rgba(61, 123, 191, 0.3);
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.7), 0 2px 12px rgba(61, 123, 191, 0.1);
  padding: 14px 18px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 12px;
  border-radius: var(--radius-xl);
  position: relative;
  overflow: hidden;
}

.templates-header::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-steel), var(--brand-flame), var(--brand-glow), var(--brand-flame), var(--brand-steel));
  background-size: 200% 100%;
  animation: shimmer 2.5s ease-in-out infinite;
}

@keyframes shimmer {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(232, 124, 58, 0.25);
  color: rgba(247, 233, 191, 0.8);
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
  position: relative;
  z-index: 1;
}

.icon-btn:hover {
  background: rgba(232, 124, 58, 0.15);
  border-color: rgba(232, 124, 58, 0.4);
  color: #ffd493;
  transform: scale(1.05);
}

.icon-btn svg {
  width: 22px;
  height: 22px;
}

.header-center {
  display: grid;
  justify-items: center;
  gap: 4px;
  position: relative;
  z-index: 1;
}

h1 {
  margin: 0;
  font-size: clamp(18px, 3.5vw, 26px);
  font-weight: 800;
  background: linear-gradient(135deg, #ffd493 0%, #ffffff 40%, #ffd493 100%);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: textShine 4s ease-in-out infinite;
}

@keyframes textShine {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.subline {
  margin: 0;
  font-size: 11px;
  letter-spacing: 0.04em;
  color: var(--text-secondary);
}

.category-tabs {
  margin-top: 18px;
  display: flex;
  gap: 10px;
  overflow-x: auto;
  padding-bottom: 4px;
}

.tab-btn {
  padding: 10px 20px;
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.05);
  border: 1px solid rgba(232, 124, 58, 0.2);
  color: var(--text-secondary);
  font-family: inherit;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
  min-height: 44px;
}

.tab-btn.active {
  background: linear-gradient(145deg, rgba(232, 90, 27, 0.25) 0%, rgba(184, 48, 0, 0.15) 100%);
  border-color: rgba(232, 124, 58, 0.5);
  color: var(--brand-glow);
}

.tab-btn:hover:not(.active) {
  background: rgba(232, 124, 58, 0.1);
  border-color: rgba(232, 124, 58, 0.3);
}

.template-list {
  margin-top: 18px;
  display: grid;
  gap: 16px;
}

.template-card {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 18px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  position: relative;
  overflow: hidden;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

.template-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark), var(--brand-glow));
}

.template-card:hover {
  transform: translateY(-2px);
  box-shadow: var(--shadow-card-hover);
}

.template-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  margin-bottom: 14px;
}

.template-info h2 {
  margin: 0;
  font-size: clamp(16px, 2.5vw, 20px);
  font-weight: 700;
  color: var(--ink);
}

.template-info p {
  margin: 4px 0 0;
  font-size: 12px;
  color: var(--text-secondary);
}

.duration-badge {
  padding: 4px 12px;
  border-radius: 20px;
  background: rgba(232, 90, 27, 0.15);
  color: var(--brand-glow);
  font-size: 12px;
  font-weight: 700;
  font-family: var(--font-numeric);
  white-space: nowrap;
}

.exercise-list {
  display: grid;
  gap: 8px;
  margin-bottom: 16px;
}

.exercise-row {
  display: grid;
  grid-template-columns: 24px 1fr auto auto;
  gap: 8px;
  align-items: center;
  padding: 8px 12px;
  background: rgba(26, 18, 8, 0.5);
  border-radius: var(--radius-sm);
  border: 1px solid rgba(232, 124, 58, 0.1);
}

.exercise-num {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background: linear-gradient(145deg, var(--brand-ember), var(--brand-spark));
  color: #fff;
  font-size: 12px;
  font-weight: 800;
  display: flex;
  align-items: center;
  justify-content: center;
}

.exercise-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
}

.exercise-detail {
  font-size: 12px;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
  font-weight: 600;
}

.exercise-note {
  font-size: 11px;
  color: var(--text-muted);
  padding: 2px 8px;
  background: rgba(255, 255, 255, 0.05);
  border-radius: 4px;
}

.template-actions {
  display: flex;
  gap: 10px;
}

.primary-btn {
  font-family: inherit;
  cursor: pointer;
  padding: 12px 24px;
  min-height: 44px;
  font-size: 14px;
  font-weight: 600;
  border-radius: var(--radius-md);
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  background: linear-gradient(145deg, #ff6b35 0%, #e85a1b 40%, #c94000 100%);
  color: #fff;
  border: 1px solid rgba(255, 179, 128, 0.3);
  box-shadow: 0 4px 16px rgba(232, 90, 27, 0.35);
  position: relative;
  overflow: hidden;
}

.primary-btn:hover {
  box-shadow: 0 12px 40px rgba(255, 107, 53, 0.65);
  transform: translateY(-3px);
}

.primary-btn:disabled {
  opacity: 0.7;
  cursor: not-allowed;
  transform: none !important;
}

.empty-state {
  text-align: center;
  padding: 40px 20px;
  color: var(--text-muted);
}

.empty-state h3 {
  margin: 0 0 8px;
  font-size: 16px;
  color: var(--ink);
}

.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2.5px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  margin-right: 6px;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

.ironforge-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  background: linear-gradient(145deg, #e86830 0%, #c94000 100%);
  color: #fff;
  border: 1px solid rgba(255, 179, 128, 0.3);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
  animation: toastSlideIn 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  max-width: 90vw;
}

@keyframes toastSlideIn {
  from { opacity: 0; transform: translateX(-50%) translateY(-20px); }
  to { opacity: 1; transform: translateX(-50%) translateY(0); }
}

@media (max-width: 600px) {
  .exercise-row {
    grid-template-columns: 24px 1fr auto;
  }
  .exercise-note {
    grid-column: 1 / -1;
  }
}
</style>
