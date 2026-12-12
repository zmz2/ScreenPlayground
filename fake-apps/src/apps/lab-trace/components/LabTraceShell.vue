<template>
  <section class="lab-shell">
    <header class="topbar">
      <div class="brand-block">
        <p class="eyebrow">{{ eyebrow }}</p>
        <h1>{{ title }}</h1>
        <p class="subtitle">{{ subtitle }}</p>
      </div>

      <nav aria-label="lab-trace navigation" class="nav-strip">
        <button
          v-for="tab in tabs"
          :key="tab.path"
          class="nav-chip"
          :class="{ active: isActive(tab.path) }"
          type="button"
          @click="go(tab.path)"
        >
          <strong>{{ tab.label }}</strong>
          <span>{{ tab.hint }}</span>
        </button>
      </nav>

      <div class="session-card">
        <span>Workbench</span>
        <strong>{{ sessionLabel }}</strong>
        <p>{{ sessionNote }}</p>
      </div>
    </header>

    <section class="kpi-row">
      <article v-for="metric in metrics" :key="metric.label" class="kpi-card" :class="metric.tone">
        <span>{{ metric.label }}</span>
        <strong>{{ metric.value }}</strong>
      </article>
    </section>

    <section class="workspace-grid">
      <aside class="left-column">
        <slot name="left" />
      </aside>
      <main class="right-column">
        <slot name="right" />
      </main>
    </section>

    <section v-if="$slots.footer" class="footer-row">
      <slot name="footer" />
    </section>

    <!-- Toast Notification -->
    <div v-if="toastText" class="lab-toast" :class="`toast-${toastType}`">
      <span>{{ toastText }}</span>
    </div>
  </section>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { eventBus } from '@/shared/controller'

  const toastText = ref('')
  const toastType = ref('success')
  let toastTimer = null

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  onMounted(() => {
    eventBus.on('apps:lab-trace:toast', ({ message, type }) => {
      showToast(message, type || 'success')
    })
  })

  defineProps({
    eyebrow: {
      type: String,
      default: 'Lab Trace',
    },
    title: {
      type: String,
      default: 'Sample Chain Workbench',
    },
    subtitle: {
      type: String,
      default: 'Demonstrates collection, testing, review, and destruction in a single closed loop.',
    },
    sessionLabel: {
      type: String,
      default: 'LAB-TRACE',
    },
    sessionNote: {
      type: String,
      default: 'Local mock data loaded.',
    },
    tabs: {
      type: Array,
      default: () => [],
    },
    metrics: {
      type: Array,
      default: () => [],
    },
  })

  const route = useRoute()
  const router = useRouter()

  function isActive (path = '') {
    return String(route.path || '').startsWith(path)
  }

  function go (path = '') {
    if (!path) return
    router.push(path)
  }
</script>

<style scoped>
.lab-shell {
  --lt-safe: #1f7a57;
  --lt-warning: #7f5e14;
  --lt-danger: #b94242;
  --lt-ink: #143026;
  --lt-muted: #557367;
  --lt-border: rgba(20, 48, 38, 0.1);
  --lt-surface: rgba(255, 255, 255, 0.92);

  min-height: 100vh;
  padding: 22px;
  background:
    radial-gradient(circle at top left, color-mix(in srgb, var(--lt-safe) 14%, transparent), transparent 28%),
    radial-gradient(circle at top right, color-mix(in srgb, var(--lt-danger) 14%, transparent), transparent 22%),
    linear-gradient(180deg, #fbfcfb 0%, #eef4f1 100%);
  color: var(--lt-ink);
  font-family: "Source Han Sans SC", "PingFang SC", "Microsoft YaHei", sans-serif;
  font-size: 18px;
}

.topbar {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 1.4fr) minmax(0, 0.8fr);
  gap: 16px;
  align-items: stretch;
}

.brand-block,
.session-card,
.kpi-card,
.nav-chip,
.left-column,
.right-column {
  border: 1px solid var(--lt-border);
  background: var(--lt-surface);
  backdrop-filter: blur(12px);
}

.brand-block,
.session-card {
  border-radius: 20px;
  padding: 18px 20px;
  box-shadow: 0 16px 36px rgba(20, 48, 38, 0.07);
}

.eyebrow {
  margin: 0 0 8px;
  color: var(--lt-safe);
  font-size: 18px;
  font-weight: 700;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.brand-block h1 {
  margin: 0;
  font-size: clamp(1.6rem, 2.4vw, 2.4rem);
  line-height: 1.12;
}

.subtitle,
.session-card p {
  margin: 10px 0 0;
  color: var(--lt-muted);
  line-height: 1.55;
  font-size: 18px;
}

.session-card > span,
.kpi-card > span {
  font-size: 16px;
}

.session-card > strong,
.kpi-card > strong {
  font-size: 22px;
}

.nav-strip {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-content: flex-start;
}

.nav-chip {
  flex: 1 1 140px;
  border-radius: 18px;
  padding: 14px 16px;
  cursor: pointer;
  text-align: left;
  color: var(--lt-ink);
  transition: transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease, background-color 0.18s ease;
  min-height: 80px;
}

.nav-chip:hover {
  background: rgba(31, 122, 87, 0.06);
  transform: translateY(-1px);
}

.nav-chip:active {
  transform: translateY(0);
  background: rgba(31, 122, 87, 0.1);
}

.nav-chip strong,
.session-card strong,
.kpi-card strong {
  display: block;
  font-size: 20px;
}

.nav-chip span,
.session-card span,
.kpi-card span {
  display: block;
  margin-top: 4px;
  color: color-mix(in srgb, var(--lt-muted) 88%, white);
  font-size: 16px;
}

.nav-chip.active {
  border-color: color-mix(in srgb, var(--lt-safe) 32%, transparent);
  box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--lt-safe) 12%, transparent), 0 10px 20px rgba(31, 122, 87, 0.08);
  transform: translateY(-1px);
}

.kpi-row {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
  margin: 16px 0;
}

.kpi-card {
  border-radius: 18px;
  padding: 14px 16px;
  box-shadow: 0 12px 26px rgba(20, 48, 38, 0.06);
}

.kpi-card span {
  font-size: 16px;
}

.kpi-card strong {
  font-size: 22px;
}

.kpi-card.safe strong {
  color: var(--lt-safe);
}

.kpi-card.warning strong {
  color: var(--lt-warning);
}

.kpi-card.danger strong {
  color: var(--lt-danger);
}

.workspace-grid {
  display: grid;
  grid-template-columns: minmax(280px, 0.85fr) minmax(0, 1.35fr);
  gap: 16px;
}

.left-column,
.right-column,
.footer-row {
  border-radius: 24px;
  padding: 18px;
  box-shadow: 0 18px 40px rgba(20, 48, 38, 0.08);
}

.left-column,
.right-column {
  min-height: calc(100vh - 240px);
}

.footer-row {
  margin-top: 16px;
}

@media (max-width: 1180px) {
  .topbar,
  .workspace-grid {
    grid-template-columns: 1fr;
  }

  .kpi-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .left-column,
  .right-column {
    min-height: auto;
  }
}

@media (max-width: 720px) {
  .lab-shell {
    padding: 14px;
  }

  .kpi-row {
    grid-template-columns: 1fr;
  }

  .nav-chip {
    flex: 1 1 100%;
    min-height: 60px;
    padding: 10px 12px;
  }

  .nav-chip strong {
    font-size: 16px;
  }

  .nav-chip span {
    font-size: 13px;
  }

  .brand-block h1 {
    font-size: 1.4rem;
  }

  .brand-block,
  .session-card {
    padding: 12px 14px;
    border-radius: 14px;
  }

  .eyebrow {
    font-size: 14px;
  }

  .subtitle,
  .session-card p {
    font-size: 14px;
  }

  .kpi-card {
    padding: 10px 12px;
    border-radius: 14px;
  }

  .kpi-card > span {
    font-size: 13px;
  }

  .kpi-card > strong {
    font-size: 18px;
  }
}

@media (max-width: 420px) {
  .lab-shell {
    padding: 10px;
  }

  .left-column,
  .right-column {
    border-radius: 14px;
    padding: 12px;
  }
}

/* ===== Toast Notification ===== */
.lab-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 8px;
  font-size: 18px;
  font-weight: 600;
  animation: lab-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
  text-align: center;
  max-width: 90vw;
}

.lab-toast.toast-success {
  background: linear-gradient(145deg, #1f7a57 0%, #166644 100%);
  color: #fff;
  border: 1px solid rgba(31, 122, 87, 0.4);
}

.lab-toast.toast-error {
  background: linear-gradient(145deg, #dc3545 0%, #a71d2a 100%);
  color: #fff;
  border: 1px solid rgba(220, 53, 69, 0.4);
}

@keyframes lab-toast-in {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}
</style>
