<template>
  <section class="win95-shell" data-testid="win95-shell">
    <article class="win95-window">
      <header class="title-bar">
        <div class="title-left">
          <span class="title-icon">▣</span>
          <strong>Unit Converter 95</strong>
        </div>
        <button aria-label="Close window" class="title-btn" type="button">×</button>
      </header>

      <!-- ===== ELDER: Fixed Status Banner ===== -->
      <div class="elder-status-banner" data-testid="win95-elder-banner">
        <span class="elder-banner-icon">📍</span>
        <span class="elder-banner-label">Current Conversion:</span>
        <strong class="elder-banner-value">{{ elderPairText }}</strong>
        <span class="elder-banner-divider">|</span>
        <span class="elder-banner-label">Session:</span>
        <span class="elder-banner-tag">{{ sessionTag || '-' }}</span>
        <span class="elder-banner-divider">|</span>
        <span class="elder-banner-label">Records:</span>
        <span class="elder-banner-tag">{{ historyCount }} entries</span>
      </div>

      <slot name="menu" />

      <nav class="view-switch" data-testid="win95-view-nav">
        <button
          class="view-switch-btn"
          :class="{ active: activeView === 'convert' }"
          type="button"
          @click="go('/apps/win-convert95')"
        >
          Start Convert
        </button>
        <button
          class="view-switch-btn"
          :class="{ active: activeView === 'history' }"
          type="button"
          @click="go('/apps/win-convert95/history')"
        >
          History
        </button>
        <button
          class="view-switch-btn"
          :class="{ active: activeView === 'help' }"
          type="button"
          @click="go('/apps/win-convert95/help')"
        >
          How to Use
        </button>
      </nav>

      <main class="dialog-body">
        <slot />
      </main>

      <slot name="panels" />

      <footer class="status-bar">
        <span data-testid="win95-status-text">{{ statusText || '-' }}</span>
        <span data-testid="win95-sync-mode">{{ syncModeLabel || '-' }}</span>
        <span data-testid="win95-precision-mode">Precision: {{ precisionMode || '-' }}</span>
      </footer>
    </article>
  </section>
</template>

<script setup>
  import { useRouter } from 'vue-router'

  const router = useRouter()

  defineProps({
    activeView: {
      type: String,
      default: 'convert',
    },
    statusText: {
      type: String,
      default: '',
    },
    syncModeLabel: {
      type: String,
      default: '',
    },
    precisionMode: {
      type: String,
      default: '',
    },
    elderPairText: {
      type: String,
      default: '-',
    },
    sessionTag: {
      type: String,
      default: '',
    },
    historyCount: {
      type: Number,
      default: 0,
    },
  })

  function go (path) {
    if (router.currentRoute.value.path === path) return
    router.push(path)
  }
</script>

<style scoped>
.win95-shell {
  min-height: 100%;
  padding: 16px;
  background: #c0c0c0;
  color: #121212;
  font-family: 'Courier New', 'Microsoft YaHei', monospace;
}

.win95-window {
  position: relative;
  max-width: 1380px;
  min-height: 740px;
  margin: 0 auto;
  border: 2px solid #000;
  background: #c0c0c0;
  box-shadow: 3px 3px 0 #000;
}

.title-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 6px 10px;
  color: #fff;
  background: linear-gradient(90deg, #001f7a 0%, #0f56bf 100%);
}

.title-left {
  display: inline-flex;
  gap: 8px;
  align-items: center;
  letter-spacing: 0.5px;
}

.title-btn,
.view-switch-btn {
  border: 1px solid #000;
  border-top-color: #fff;
  border-left-color: #fff;
  border-right-color: #5a5a5a;
  border-bottom-color: #5a5a5a;
  border-radius: 0;
  background: #c0c0c0;
  color: #111;
}

.title-btn {
  min-width: 24px;
  padding: 3px 8px;
  font-weight: 700;
}

.view-switch {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  padding: 8px 10px 10px;
}

.view-switch-btn {
  padding: 8px 14px;
  min-height: 40px;
  min-width: 44px;
  font: inherit;
  font-size: 0.88rem;
  cursor: pointer;
}

.view-switch-btn.active {
  border-top-color: #5a5a5a;
  border-left-color: #5a5a5a;
  border-right-color: #fff;
  border-bottom-color: #fff;
  background: #d4d0c8;
  transform: translate(1px, 1px);
}

.dialog-body {
  display: grid;
  gap: 10px;
  padding: 0 10px 10px;
}

/* ===== ELDER: Fixed Status Banner ===== */
.elder-status-banner {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 6px 12px;
  padding: 8px 12px;
  background: linear-gradient(90deg, #001f7a 0%, #0f56bf 100%);
  color: #fff;
  font-size: 0.82rem;
}

.elder-banner-icon {
  font-size: 0.9rem;
}

.elder-banner-label {
  color: #a8c8ff;
  font-size: 0.78rem;
}

.elder-banner-value {
  color: #fff;
  font-size: 0.9rem;
  font-weight: 700;
}

.elder-banner-divider {
  color: #5588cc;
  font-size: 0.8rem;
}

.elder-banner-tag {
  background: rgba(255, 255, 255, 0.15);
  padding: 2px 8px;
  border-radius: 2px;
  font-size: 0.8rem;
  color: #fff;
}

.status-bar {
  display: flex;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 10px;
  padding: 6px 10px;
  border-top: 2px solid #fff;
  background: #c0c0c0;
  font-size: 0.82rem;
}

@media (max-width: 900px) {
  .win95-shell {
    padding: 10px;
  }

  .view-switch {
    display: grid;
    grid-template-columns: 1fr;
  }

  .win95-window {
    min-height: auto;
  }
}
</style>
