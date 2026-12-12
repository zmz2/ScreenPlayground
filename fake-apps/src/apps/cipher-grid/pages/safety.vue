<template>
  <section class="safety-page" data-testid="cipher-safety-shell">
    <!-- Header -->
    <header class="safety-topbar">
      <button class="ghost-btn" data-testid="cipher-safety-back" type="button" @click="goHome">
        <svg
          fill="none"
          height="16"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
          width="16"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
        Back
      </button>
      <div class="topbar-center">
        <p class="kicker">Risk Check</p>
        <h1>Handle the Most Dangerous Issues First</h1>
      </div>
      <div class="topbar-actions">
        <button class="action-btn" type="button" @click="openGenerator">
          <svg
            fill="none"
            height="14"
            stroke="currentColor"
            stroke-width="2"
            viewBox="0 0 24 24"
            width="14"
          >
            <path d="M15 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm-3 11.5V14l-3-3 3-3v2.5m0-2.5L7 10m5 8l3 3 3-3m-3-3v4" />
          </svg>
          Open Generator
        </button>
      </div>
    </header>

    <section class="safety-layout">
      <!-- Summary Card -->
      <article class="summary-card">
        <div class="summary-header">
          <div class="summary-icon">
            <svg
              fill="none"
              height="24"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="24"
            >
              <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div>
            <p class="kicker">Risk Summary</p>
            <p class="summary-sub">{{ store.lastActionText }}</p>
          </div>
        </div>
        <div class="stats">
          <div class="stat-card stat-red">
            <strong>{{ store.securityInsights.duplicateCount }}</strong>
            <span>Reused Passwords</span>
          </div>
          <div class="stat-card stat-orange">
            <strong>{{ store.securityInsights.staleCount }}</strong>
            <span>Not Rotated</span>
          </div>
          <div class="stat-card stat-yellow">
            <strong>{{ store.securityInsights.weakCount }}</strong>
            <span>Weak Passwords</span>
          </div>
          <div class="stat-card stat-blue">
            <strong>{{ store.securityInsights.dueSoonCount }}</strong>
            <span>Expiring Soon</span>
          </div>
        </div>
      </article>

      <!-- Controls Card -->
      <article class="controls-card">
        <div class="controls">
          <button
            class="primary-btn"
            data-testid="cipher-manual-sync"
            :disabled="syncing"
            type="button"
            @click="manualSync"
          >
            <svg
              v-if="!syncing"
              fill="none"
              height="15"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="15"
            >
              <polyline points="23 4 23 10 17 10" /><polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
            <svg
              v-else
              class="spin"
              fill="none"
              height="15"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="15"
            >
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
            </svg>
            {{ syncing ? 'Syncing...' : 'Refresh Risk Results' }}
          </button>
          <button
            class="action-btn"
            data-testid="cipher-capture-snapshot"
            :disabled="capturing"
            type="button"
            @click="captureSnapshot"
          >
            <svg
              v-if="!capturing"
              fill="none"
              height="14"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="14"
            >
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            <svg
              v-else
              class="spin"
              fill="none"
              height="14"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="14"
            >
              <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
            </svg>
            {{ capturing ? 'Recording...' : 'Record Current Risk' }}
          </button>
          <button class="action-btn" data-testid="cipher-clear-log" type="button" @click="clearLog">Clear Recent Records</button>
        </div>
        <p class="status-line">
          <span class="sync-dot" :class="store.sync.status === 'synced' ? 'synced' : 'idle'" />
          Sync Status: {{ store.sync.status === 'synced' ? 'Synced' : store.sync.status === 'syncing' ? 'Syncing...' : 'Not Synced' }}
          · Last Sync: {{ formatTimestamp(store.sync.lastSyncAt) }}
        </p>
      </article>

      <!-- Risk List -->
      <article class="risk-card">
        <div class="card-head">
          <div class="card-title">
            <svg
              fill="none"
              height="16"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="16"
            >
              <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>Risk List</span>
          </div>
          <span class="count-badge" :class="{ danger: store.highRiskEntries.length > 0 }">{{ store.highRiskEntries.length }} items</span>
        </div>
        <div class="risk-list">
          <button
            v-for="entry in store.highRiskEntries"
            :key="entry.id"
            class="risk-row"
            type="button"
            @click="openEntry(entry.id)"
          >
            <div class="risk-row-left">
              <strong>{{ entry.title }}</strong>
              <small>{{ entry.risk.badges.join(' / ') || 'Needs inspection' }}</small>
            </div>
            <svg
              fill="none"
              height="16"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="16"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
          <div v-if="store.highRiskEntries.length === 0" class="empty-state">
            <svg
              fill="none"
              height="32"
              stroke="currentColor"
              stroke-width="1.5"
              viewBox="0 0 24 24"
              width="32"
            >
              <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p>No high-risk records at the moment</p>
          </div>
        </div>
      </article>

      <!-- Restore Points -->
      <article class="restore-card">
        <div class="card-head">
          <div class="card-title">
            <svg
              fill="none"
              height="16"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="16"
            >
              <polyline points="1 4 1 10 7 10" /><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10" />
            </svg>
            <span>Recent Records</span>
          </div>
          <span class="count-badge">{{ store.recentRestorePoints.length }} items</span>
        </div>
        <div class="restore-list">
          <div v-for="point in store.recentRestorePoints" :key="point.id" class="restore-row">
            <div class="restore-info">
              <strong>{{ point.reason }}</strong>
              <p>{{ point.summary.focusTitle }} · {{ point.summary.groupName }}</p>
              <small>{{ formatTimestamp(point.createdAt) }}</small>
            </div>
            <button class="action-btn small" :data-testid="`cipher-restore-point-${point.id}`" type="button" @click="restorePoint(point.id)">View</button>
          </div>
          <div v-if="store.recentRestorePoints.length === 0" class="empty-state">
            <p>No recent records yet</p>
          </div>
        </div>
      </article>

      <!-- Activity Log -->
      <article class="log-card">
        <div class="card-head">
          <div class="card-title">
            <svg
              fill="none"
              height="16"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="16"
            >
              <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>Recent Changes</span>
          </div>
          <span class="count-badge">{{ store.recentActivities.length }} items</span>
        </div>
        <div class="log-list">
          <div v-for="item in store.recentActivities" :key="item.id" class="log-row">
            <strong>{{ item.title }}</strong>
            <p>{{ item.detail }}</p>
            <small>{{ formatTimestamp(item.createdAt) }}</small>
          </div>
          <div v-if="store.recentActivities.length === 0" class="empty-state">
            <p>No log records yet</p>
          </div>
        </div>
      </article>
    </section>

    <CipherTabBar v-if="store.security.unlocked" active-tab="safety" />
  </section>
</template>

<script setup>
  import CipherTabBar from '@/apps/cipher-grid/components/CipherTabBar.vue'
  import { useCipherGridStore } from '@/apps/cipher-grid/stores/cipherGrid'

  const route = useRoute()
  const router = useRouter()
  const store = useCipherGridStore()
  const syncing = ref(false)
  const capturing = ref(false)

  onMounted(async () => {
    await store.bootstrap()
    if (!store.security.unlocked) {
      router.replace('/apps/cipher-grid')
    }
  })

  function formatTimestamp (value) {
    if (!value) return 'Not recorded'
    return new Date(value).toLocaleString('en-US', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    })
  }

  async function manualSync () {
    syncing.value = true
    await store.manualSync('safety-desk')
    syncing.value = false
  }

  async function captureSnapshot () {
    capturing.value = true
    await store.captureWorkspaceSnapshot('Safety Page Record', 'Record current risk and group situation.')
    capturing.value = false
  }

  async function clearLog () {
    await store.clearActivityLog()
  }

  async function restorePoint (pointId) {
    const ok = await store.restoreFromPoint(pointId, 'safety-restore')
    if (!ok) return
    const entryFromQuery = String(route.query.entry || '')
    if (entryFromQuery && store.entries.some(item => item.id === entryFromQuery)) {
      router.push(`/apps/cipher-grid/entry/${entryFromQuery}`)
      return
    }
    router.push('/apps/cipher-grid')
  }

  function openEntry (entryId) {
    router.push(`/apps/cipher-grid/entry/${entryId}`)
  }

  function openGenerator () {
    const entryFromQuery = String(route.query.entry || '')
    const query = entryFromQuery ? `?entry=${entryFromQuery}` : ''
    router.push(`/apps/cipher-grid/generator${query}`)
  }

  function goHome () {
    router.push('/apps/cipher-grid')
  }
</script>

<style scoped>
.safety-page {
  --bg-dark: #070d1a;
  --bg-mid: #0c1526;
  --accent-gold: #c9973a;
  --accent-gold-light: #e8b95c;
  --accent-teal: #1aab6e;
  --accent-red: #d45050;
  --text-primary: #e4ecf7;
  --text-secondary: #7a90a8;
  --text-muted: #3f5470;
  --glass-bg: rgba(7, 13, 26, 0.82);
  --glass-border: rgba(201, 151, 58, 0.14);
  --radius-lg: 20px;
  --radius-md: 16px;
  --radius-sm: 12px;
  min-height: calc(100vh - 24px);
  padding: 16px 16px 100px;
  color: var(--text-primary);
  background:
    radial-gradient(ellipse at 85% 5%, rgba(201, 151, 58, 0.07) 0%, transparent 50%),
    radial-gradient(ellipse at 15% 12%, rgba(212, 80, 80, 0.05) 0%, transparent 45%),
    repeating-linear-gradient(0deg, transparent, transparent 48px, rgba(201, 151, 58, 0.012) 48px, rgba(201, 151, 58, 0.012) 49px),
    repeating-linear-gradient(90deg, transparent, transparent 48px, rgba(201, 151, 58, 0.012) 48px, rgba(201, 151, 58, 0.012) 49px),
    linear-gradient(180deg, var(--bg-dark) 0%, var(--bg-mid) 34%, #e2e8ee 34%, #edf1f5 100%);
  font-family: 'IBM Plex Sans', 'Avenir Next', 'PingFang SC', sans-serif;
}

.safety-topbar {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
  padding: 14px 18px;
  border-radius: var(--radius-lg);
  background: var(--glass-bg);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border: 1px solid var(--glass-border);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
}

.topbar-center { flex: 1; min-width: 0; }
.safety-topbar h1 {
  margin: 0;
  font-family: 'IBM Plex Sans Condensed', 'DIN Condensed', 'PingFang SC', sans-serif;
  font-size: 1.05rem;
}
.safety-topbar p { margin: 4px 0 0; color: var(--text-secondary); }
.topbar-actions { display: flex; gap: 8px; }

.kicker { margin: 0; font-size: 10px; letter-spacing: 0.25em; text-transform: uppercase; color: var(--text-muted); }

.ghost-btn, .action-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid rgba(201, 151, 58, 0.2);
  border-radius: 999px;
  padding: 8px 14px;
  background: rgba(201, 151, 58, 0.07);
  color: var(--text-secondary);
  cursor: pointer;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  min-height: 38px;
  transition: all 0.2s ease;
}
.ghost-btn:hover, .action-btn:hover {
  background: rgba(201, 151, 58, 0.12);
  color: var(--accent-gold-light);
  transform: translateY(-1px);
}
.action-btn.small { min-height: 32px; padding: 5px 10px; font-size: 11px; }

.primary-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-radius: var(--radius-sm);
  padding: 10px 16px;
  background: linear-gradient(135deg, var(--accent-gold), #a07830);
  color: #fff;
  font-weight: 700;
  font-size: 13px;
  font-family: inherit;
  border: none;
  cursor: pointer;
  box-shadow: 0 4px 16px rgba(160, 120, 48, 0.35);
  transition: all 0.2s ease;
  min-height: 44px;
}
.primary-btn:hover { box-shadow: 0 6px 24px rgba(160, 120, 48, 0.45); transform: translateY(-1px); }

.safety-layout {
  margin-top: 14px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

/* Summary Card */
.summary-card, .controls-card {
  grid-column: span 2;
  border-radius: var(--radius-lg);
  background: rgba(248, 251, 253, 0.97);
  border: 1px solid rgba(14, 23, 32, 0.1);
  box-shadow: 0 8px 24px rgba(10, 18, 28, 0.15);
  padding: 16px;
  color: #162331;
}

.summary-header { display: flex; align-items: center; gap: 14px; margin-bottom: 16px; }
.summary-icon {
  width: 46px;
  height: 46px;
  border-radius: 14px;
  background: rgba(224, 85, 85, 0.1);
  border: 1px solid rgba(224, 85, 85, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--accent-red);
  flex-shrink: 0;
}
.summary-sub { margin: 4px 0 0; font-size: 12px; color: #627584; }

.stats { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
.stat-card {
  padding: 14px 12px;
  border-radius: var(--radius-sm);
  text-align: center;
  border: 1px solid transparent;
}
.stat-card strong { display: block; font-size: 28px; font-weight: 800; margin-bottom: 3px; }
.stat-card span { font-size: 11px; font-weight: 600; }
.stat-red { background: rgba(212, 80, 80, 0.08); border-color: rgba(212, 80, 80, 0.15); color: #c0392b; }
.stat-orange { background: rgba(201, 151, 58, 0.08); border-color: rgba(201, 151, 58, 0.15); color: #a07830; }
.stat-yellow { background: rgba(224, 180, 40, 0.08); border-color: rgba(224, 180, 40, 0.15); color: #8a6a10; }
.stat-blue { background: rgba(26, 171, 110, 0.08); border-color: rgba(26, 171, 110, 0.15); color: var(--accent-teal); }

/* Controls */
.controls { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 10px; }
.status-line {
  display: flex;
  align-items: center;
  gap: 7px;
  margin: 0;
  font-size: 12px;
  color: #627584;
}
.sync-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}
.sync-dot.idle { background: #9ab0c2; }
.sync-dot.synced { background: var(--accent-teal); box-shadow: 0 0 6px var(--accent-teal); animation: pulse-dot 2s ease-in-out infinite; }
@keyframes pulse-dot {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.6; }
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
.spin { animation: spin 1s linear infinite; }

.primary-btn:disabled { opacity: 0.6; cursor: not-allowed; }
.action-btn:disabled { opacity: 0.6; cursor: not-allowed; }

/* Cards */
.risk-card, .restore-card, .log-card {
  border-radius: var(--radius-lg);
  background: rgba(248, 251, 253, 0.97);
  border: 1px solid rgba(14, 23, 32, 0.1);
  box-shadow: 0 8px 24px rgba(10, 18, 28, 0.15);
  padding: 16px;
  color: #162331;
}

.card-head {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(20, 40, 70, 0.08);
  margin-bottom: 10px;
}
.card-title { display: flex; align-items: center; gap: 7px; font-size: 13px; font-weight: 700; color: var(--accent-gold); }

.count-badge {
  background: rgba(201, 151, 58, 0.06);
  color: var(--accent-gold-light);
  border-radius: 999px;
  padding: 3px 10px;
  font-size: 11px;
  font-weight: 700;
  border: 1px solid rgba(201, 151, 58, 0.1);
}
.count-badge.danger {
  background: rgba(212, 80, 80, 0.08);
  color: #e07070;
  border-color: rgba(212, 80, 80, 0.18);
}

.risk-list, .restore-list, .log-list { display: grid; gap: 6px; }

.risk-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 14px;
  border-radius: var(--radius-sm);
  background: rgba(224, 85, 85, 0.04);
  border: 1px solid rgba(224, 85, 85, 0.1);
  cursor: pointer;
  font: inherit;
  color: inherit;
  text-align: left;
  transition: all 0.2s ease;
}
.risk-row:hover {
  background: rgba(212, 80, 80, 0.07);
  border-color: rgba(212, 80, 80, 0.18);
  transform: translateY(-1px);
}
.risk-row-left { display: flex; flex-direction: column; gap: 3px; }
.risk-row strong { font-size: 13px; }
.risk-row small { color: #6d7e8c; font-size: 11px; }

.restore-row, .log-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
  padding: 11px 14px;
  border-radius: var(--radius-sm);
  background: rgba(10, 18, 28, 0.03);
  border: 1px solid rgba(20, 40, 70, 0.06);
}
.restore-info { display: flex; flex-direction: column; gap: 3px; }
.restore-info strong, .log-row strong { display: block; font-size: 13px; }
.restore-info p, .log-row p { margin: 2px 0 0; font-size: 12px; color: #627584; }
.restore-info small, .log-row small { color: #9ab0c2; font-size: 11px; }

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  padding: 20px;
  color: #9ab0c2;
  font-size: 13px;
  text-align: center;
}
.empty-state p { margin: 0; }

@media (max-width: 1020px) { .safety-layout { grid-template-columns: 1fr; } .summary-card, .controls-card { grid-column: auto; } .stats { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 860px) { .safety-topbar { flex-direction: column; gap: 8px; } }
@media (max-width: 720px) { .safety-page { padding: 10px 10px 86px; } }
</style>
