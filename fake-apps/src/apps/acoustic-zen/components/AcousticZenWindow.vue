<template>
  <section class="acoustic-shell" data-testid="acoustic-shell">
    <div class="bg-orb orb-a" />
    <div class="bg-orb orb-b" />
    <div class="bg-orb orb-c" />

    <article class="window">
      <header class="window-head">
        <div class="brand">
          <div class="brand-icon">
            <svg
              aria-hidden="true"
              class="zen-circle"
              fill="none"
              viewBox="0 0 40 40"
              xmlns="http://www.w3.org/2000/svg"
            >
              <circle
                cx="20"
                cy="20"
                r="18"
                stroke="#e07a5f"
                stroke-dasharray="4 3"
                stroke-width="2.5"
              />
              <circle
                cx="20"
                cy="20"
                r="8"
                stroke="#d4685a"
                stroke-dasharray="2 2"
                stroke-width="1.5"
              />
              <circle cx="20" cy="20" fill="#e07a5f" r="2.5" />
            </svg>
          </div>
          <div class="brand-text">
            <p class="brand-kicker">Acoustic Zen · Kitchen Planner</p>
            <h1>What to Cook First Today</h1>
          </div>
        </div>
        <div class="route-hint">
          <span>{{ stageTitle }}</span>
          <small>{{ stageHint }}</small>
        </div>
      </header>

      <nav class="view-nav" data-testid="acoustic-view-nav">
        <button
          class="view-btn"
          :class="{ active: activeView === 'overview' }"
          data-testid="acoustic-view-overview"
          type="button"
          @click="go('/apps/acoustic-zen')"
        >
          Today's Plan
        </button>
        <button
          class="view-btn"
          :class="{ active: activeView === 'mix' }"
          data-testid="acoustic-view-mix"
          type="button"
          @click="go('/apps/acoustic-zen/mix')"
        >
          Adjust Recipe
        </button>
        <button
          class="view-btn"
          :class="{ active: activeView === 'cook' }"
          data-testid="acoustic-view-cook"
          type="button"
          @click="go('/apps/acoustic-zen/cook')"
        >
          Cooking Timer
        </button>
      </nav>

      <main class="window-body">
        <slot />
      </main>

      <footer class="status-line">
        <span>{{ statusText || 'Ready' }}</span>
        <span>{{ activePresetLabel }}</span>
        <span>{{ remainingLabel }}</span>
      </footer>
    </article>
  </section>
</template>

<script setup>
  import { onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import { useAcousticZenStore } from '@/apps/acoustic-zen/stores/acousticZen'
  import { buildInitialState } from '@/apps/acoustic-zen/services/mockApi'

  const router = useRouter()
  const store = useAcousticZenStore()

  defineProps({
    activeView: {
      type: String,
      default: 'overview',
    },
    stageTitle: {
      type: String,
      default: '',
    },
    stageHint: {
      type: String,
      default: '',
    },
    statusText: {
      type: String,
      default: '',
    },
    activePresetLabel: {
      type: String,
      default: '',
    },
    remainingLabel: {
      type: String,
      default: '',
    },
  })

  onMounted(() => {
    if (typeof window !== 'undefined') {
      window.__ACOUSTIC_ZEN_RESET__ = async () => {
        const snapshot = buildInitialState()
        store.resetToState(snapshot)
        await router.push('/apps/acoustic-zen')
        return snapshot
      }
    }
  })

  function go (path) {
    if (router.currentRoute.value.path === path) return
    const viewMap = {
      '/apps/acoustic-zen': 'overview',
      '/apps/acoustic-zen/mix': 'mix',
      '/apps/acoustic-zen/cook': 'cook',
    }
    const view = viewMap[path] || 'overview'
    store.setActiveView(view)
    router.push(path)
  }
</script>

<style scoped>
.acoustic-shell {
  min-height: 100%;
  padding: clamp(14px, 2.4vw, 28px);
  background: radial-gradient(ellipse at 20% 10%, #faf6f1 0%, #f0e8df 35%, #e6dcd2 65%, #ddd0c5 100%);
  position: relative;
  overflow: hidden;
  font-family: 'Trebuchet MS', 'Avenir Next', 'PingFang SC', 'Noto Sans SC', sans-serif;
  color: #2d3f57;
}

.bg-orb {
  position: absolute;
  border-radius: 50%;
  pointer-events: none;
  opacity: 0.55;
  animation: zen-breathe 7s ease-in-out infinite;
}

.orb-a { animation-delay: 0s; }
.orb-b { animation-delay: -2.5s; animation-duration: 9s; }
.orb-c { animation-delay: -4.5s; animation-duration: 8s; }

@keyframes zen-breathe {
  0%, 100% { opacity: 0.35; transform: scale(1); }
  50% { opacity: 0.6; transform: scale(1.06); }
}

.orb-a {
  width: 300px;
  height: 300px;
  right: -80px;
  top: -120px;
  background: radial-gradient(circle, rgba(255, 238, 225, 0.95) 0%, rgba(255, 238, 225, 0) 70%);
}

.orb-b {
  width: 200px;
  height: 200px;
  left: -70px;
  top: 45%;
  background: radial-gradient(circle, rgba(240, 218, 200, 0.75) 0%, rgba(240, 218, 200, 0) 70%);
}

.orb-c {
  width: 320px;
  height: 320px;
  right: 20%;
  bottom: -180px;
  background: radial-gradient(circle, rgba(225, 205, 185, 0.7) 0%, rgba(225, 205, 185, 0) 70%);
}

.window {
  position: relative;
  z-index: 1;
  border-radius: 24px;
  background: linear-gradient(158deg, #f7f2ec 0%, #ede5dd 50%, #e3dace 100%);
  box-shadow: 12px 12px 28px rgba(175, 160, 148, 0.45), -10px -10px 24px rgba(255, 252, 248, 0.92);
  padding: 14px;
  display: grid;
  gap: 12px;
}

.window-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
}

.brand {
  display: flex;
  align-items: center;
  gap: 12px;
}

.brand-icon {
  flex-shrink: 0;
  width: 44px;
  height: 44px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.zen-circle {
  width: 40px;
  height: 40px;
  animation: zen-rotate 20s linear infinite;
}

@keyframes zen-rotate {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}

.brand-text {
  display: grid;
  gap: 2px;
}

.brand-kicker {
  margin: 0;
  font-size: 12px;
  letter-spacing: 0.14em;
  color: #e07a5f;
  text-transform: uppercase;
  font-weight: 600;
}

.brand h1 {
  margin: 0;
  font-size: clamp(20px, 2.2vw, 26px);
  line-height: 1.15;
  color: #2d3f57;
}

.route-hint {
  border-radius: 16px;
  padding: 8px 10px;
  background: linear-gradient(145deg, #e5e0d8, #d9d4cc);
  box-shadow: inset 5px 5px 10px rgba(180, 172, 162, 0.42), inset -5px -5px 10px rgba(250, 247, 243, 0.86);
  display: grid;
  gap: 2px;
  text-align: right;
}

.route-hint span {
  font-weight: 700;
  font-size: 13px;
  color: #5a4540;
}

.route-hint small {
  color: #8a7a70;
  font-size: 12px;
}

.view-nav {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.view-btn {
  border: 0;
  border-radius: 999px;
  padding: 10px 18px;
  font: inherit;
  color: #4a3f38;
  background: linear-gradient(145deg, #f0ebe5, #e5dfd8);
  box-shadow: 5px 5px 12px rgba(175, 165, 155, 0.45), -5px -5px 12px rgba(255, 252, 248, 0.88);
  cursor: pointer;
  min-height: 44px;
  min-width: 44px;
  transition: all 0.22s ease;
  font-weight: 600;
}

.view-btn:hover {
  color: #c4604e;
  transform: translateY(-2px);
  box-shadow: 7px 7px 14px rgba(175, 165, 155, 0.5), -7px -7px 14px rgba(255, 252, 248, 0.92);
}

.view-btn:focus-visible {
  outline: 3px solid #e07a5f;
  outline-offset: 2px;
}

.view-btn.active {
  background: linear-gradient(145deg, #d97c5e 0%, #c4604e 100%);
  color: #fff;
  box-shadow: inset 3px 3px 8px rgba(170, 80, 60, 0.28), inset -3px -3px 8px rgba(255, 200, 180, 0.2), 0 0 0 3px rgba(217, 124, 94, 0.25);
  font-weight: 700;
  transform: translateY(0);
  border-bottom: 3px solid rgba(255, 200, 180, 0.4);
}

.window-body {
  display: grid;
  gap: 10px;
}

.status-line {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 8px;
  border-radius: 14px;
  background: linear-gradient(145deg, #ece5dd, #e3dcd4);
  box-shadow: inset 4px 4px 10px rgba(180, 170, 160, 0.38), inset -4px -4px 10px rgba(252, 249, 245, 0.88);
  padding: 10px 14px;
  font-size: 13px;
  color: #5a4e44;
}

@media (max-width: 900px) {
  .window-head {
    flex-direction: column;
  }

  .route-hint {
    text-align: left;
    width: 100%;
  }

  .view-nav {
    display: grid;
    grid-template-columns: 1fr;
  }
}
</style>
