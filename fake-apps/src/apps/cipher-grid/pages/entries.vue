<template>
  <section class="entries-page" data-testid="cipher-entries-shell">
    <!-- Header -->
    <header class="entries-header">
      <div class="title-row">
        <button class="ghost-btn" data-testid="cipher-entries-back-home" type="button" @click="goHome">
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
        <div>
          <h1>Password List</h1>
          <p class="muted">Current group: {{ store.selectedGroupInsights.groupName }} · {{ activeRows.length }} password records</p>
        </div>
      </div>
      <div class="header-actions">
        <button class="action-btn primary" data-testid="cipher-open-compose-new" type="button" @click="openComposeNew">
          <svg
            fill="none"
            height="14"
            stroke="currentColor"
            stroke-width="2"
            viewBox="0 0 24 24"
            width="14"
          >
            <line x1="12" x2="12" y1="5" y2="19" /><line x1="5" x2="19" y1="12" y2="12" />
          </svg>
          New
        </button>
        <button class="action-btn" data-testid="cipher-open-generator-center" type="button" @click="openGenerator">Generator</button>
        <button class="action-btn" data-testid="cipher-open-safety-center" type="button" @click="openSafety">Safety Check</button>
      </div>
    </header>

    <section class="entries-layout">
      <!-- Group Rail -->
      <aside class="group-rail">
        <div class="rail-header">
          <svg
            fill="none"
            height="15"
            stroke="currentColor"
            stroke-width="2"
            viewBox="0 0 24 24"
            width="15"
          >
            <path d="M4 6h16M4 10h16M4 14h16M4 18h16" />
          </svg>
          <span>Groups</span>
          <span class="rail-count">{{ store.vaultSections.length }} groups</span>
          <button
            class="rail-add-btn"
            data-testid="cipher-add-group-btn"
            type="button"
            @click="showAddGroup = !showAddGroup"
          >
            +
          </button>
        </div>
        <div v-if="showAddGroup" class="add-group-form">
          <input
            v-model="newGroupName"
            class="field-input"
            data-testid="cipher-new-group-input"
            placeholder="New group name"
            @keydown.enter="confirmAddGroup"
          >
          <button
            class="action-btn"
            data-testid="cipher-confirm-add-group"
            type="button"
            @click="confirmAddGroup"
          >
            Add
          </button>
        </div>
        <div class="rail-list">
          <button
            class="group-btn"
            :class="{ active: store.selectedGroupId === '' }"
            data-testid="cipher-group-all"
            type="button"
            @click="chooseAllGroups"
          >
            <div class="group-btn-left">
              <span class="group-name">All Entries</span>
              <span class="group-count">{{ store.totalEntryCount }} items</span>
            </div>
            <div class="group-btn-right">
              <svg
                fill="none"
                height="13"
                stroke="currentColor"
                stroke-width="2"
                viewBox="0 0 24 24"
                width="13"
              >
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </div>
          </button>
          <button
            v-for="section in store.vaultSections"
            :key="section.id"
            class="group-btn"
            :class="{ active: section.id === store.selectedGroupId }"
            :data-testid="`cipher-group-${section.id}`"
            type="button"
            @click="chooseGroup(section.id)"
          >
            <div class="group-btn-left">
              <span class="group-name">{{ section.name }}</span>
              <span class="group-count">{{ section.entryCount }} items</span>
            </div>
            <div class="group-btn-right">
              <span v-if="section.riskCount > 0" class="risk-pill">{{ section.riskCount }}</span>
              <svg
                fill="none"
                height="13"
                stroke="currentColor"
                stroke-width="2"
                viewBox="0 0 24 24"
                width="13"
              >
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </div>
          </button>
        </div>
      </aside>

      <!-- Ledger Pane -->
      <main class="ledger-pane">
        <div class="toolbar">
          <div class="search-wrap">
            <svg
              class="search-icon"
              fill="none"
              height="15"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="15"
            >
              <circle cx="11" cy="11" r="8" /><line x1="21" x2="16.65" y1="21" y2="16.65" />
            </svg>
            <input
              v-model="searchInput"
              class="field-input search-input"
              data-testid="cipher-search-input"
              placeholder="Search title / username / notes"
              type="search"
              @input="handleSearch"
            >
          </div>
          <select v-model="sortMode" class="field-input sort-select" data-testid="cipher-sort-select" @change="handleSort">
            <option v-for="item in sortOptions" :key="item.value" :value="item.value">{{ item.label }}</option>
          </select>
        </div>

        <div v-if="activeRows.length > 0" class="entry-list">
          <button
            v-for="item in activeRows"
            :key="item.id"
            class="entry-row"
            :class="{ selected: item.id === store.selectedEntryId }"
            :data-testid="`cipher-entry-row-${item.id}`"
            type="button"
            @click="openEntry(item.id)"
          >
            <div class="entry-main">
              <span class="entry-title">{{ item.title }}</span>
              <span class="entry-user">{{ item.username || 'No username' }}</span>
            </div>
            <div class="entry-meta-col">
              <span class="tier-badge" :class="item.securityTier === 'High Strength' ? 'tier-high' : 'tier-mid'">{{ item.securityTier }}</span>
              <span class="due-label">{{ formatDueLabel(item.risk?.dueInDays) }}</span>
            </div>
            <div class="entry-risk" :class="riskClass(item.risk?.riskLevel)">
              {{ (item.risk?.badges || []).join(' / ') || 'Normal' }}
            </div>
            <svg
              class="entry-arrow"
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
        </div>
        <div v-else class="empty-box">
          <svg
            fill="none"
            height="36"
            stroke="currentColor"
            stroke-width="1.5"
            viewBox="0 0 24 24"
            width="36"
          >
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          <p>No password records match the current filter<br><small>Try adjusting the group or search criteria</small></p>
        </div>
      </main>

      <!-- Side Pane -->
      <aside class="side-pane">
        <div class="side-section">
          <div class="side-head">
            <svg
              fill="none"
              height="14"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="14"
            >
              <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <strong>Priority</strong>
            <span class="side-count">{{ store.highRiskEntries.length }}</span>
          </div>
          <div class="side-list">
            <button
              v-for="item in store.highRiskEntries"
              :key="item.id"
              class="risk-row"
              :data-testid="`cipher-risk-row-${item.id}`"
              type="button"
              @click="openEntry(item.id)"
            >
              <strong>{{ item.title }}</strong>
              <small>{{ item.risk.badges.join(' / ') || 'Needs inspection' }}</small>
            </button>
            <div v-if="store.highRiskEntries.length === 0" class="empty-mini">No high-risk password records at the moment</div>
          </div>
        </div>

        <div class="side-section">
          <div class="side-head">
            <svg
              fill="none"
              height="14"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="14"
            >
              <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <strong>Recent Activity</strong>
            <span class="side-count">{{ store.recentActivities.length }}</span>
          </div>
          <div class="side-list">
            <div v-for="item in store.recentActivities.slice(0, 5)" :key="item.id" class="activity-row">
              <strong>{{ item.title }}</strong>
              <small>{{ item.detail }}</small>
            </div>
            <div v-if="store.recentActivities.length === 0" class="empty-mini">No activity records yet</div>
          </div>
        </div>
      </aside>
    </section>

    <CipherTabBar v-if="store.security.unlocked" active-tab="entries" />
  </section>
</template>

<script setup>
  import CipherTabBar from '@/apps/cipher-grid/components/CipherTabBar.vue'
  import { useCipherGridStore } from '@/apps/cipher-grid/stores/cipherGrid'

  const route = useRoute()
  const router = useRouter()
  const store = useCipherGridStore()

  const searchInput = ref('')
  const sortMode = ref('updated-desc')
  const showAddGroup = ref(false)
  const newGroupName = ref('')

  const sortOptions = [
    { label: 'Recently Updated', value: 'updated-desc' },
    { label: 'Earliest Updated', value: 'updated-asc' },
    { label: 'Title A-Z', value: 'title-asc' },
    { label: 'Title Z-A', value: 'title-desc' },
  ]

  const activeRows = computed(() => store.activeEntriesDecorated)

  onMounted(async () => {
    await store.bootstrap()
    if (!store.security.unlocked) {
      router.replace('/apps/cipher-grid')
      return
    }
    syncControlsFromStore()
    applyGroupQuery()
  })

  watch(() => route.query.group, applyGroupQuery)

  function syncControlsFromStore () {
    searchInput.value = store.searchQuery
    sortMode.value = store.sortMode
  }

  function applyGroupQuery () {
    const groupId = String(route.query.group || '')
    if (!groupId) return
    if (!store.groups.some(item => item.id === groupId)) return
    store.setSelectedGroup(groupId)
  }

  function chooseGroup (groupId) {
    if (!store.setSelectedGroup(groupId)) return
    router.replace(`/apps/cipher-grid/entries?group=${groupId}`)
  }

  function chooseAllGroups () {
    store.selectedGroupId = ''
    store.persist()
    router.replace('/apps/cipher-grid/entries')
  }

  function confirmAddGroup () {
    const name = newGroupName.value.trim()
    if (!name) return
    const created = store.createGroup({ name })
    if (created) {
      newGroupName.value = ''
      showAddGroup.value = false
      router.replace(`/apps/cipher-grid/entries?group=${created.id}`)
    }
  }

  function handleSearch () {
    store.setSearchQuery(searchInput.value)
  }

  function handleSort () {
    store.setSortMode(sortMode.value)
  }

  function formatDueLabel (days) {
    const safeDays = Number(days || 0)
    if (safeDays <= 0) return 'Expired'
    return `${safeDays} days`
  }

  function riskClass (level) {
    if (level === 'high') return 'risk-high'
    if (level === 'medium') return 'risk-medium'
    return 'risk-low'
  }

  function openEntry (entryId) {
    router.push(`/apps/cipher-grid/entry/${entryId}`)
  }

  function openComposeNew () {
    router.push('/apps/cipher-grid/compose/new')
  }

  function openGenerator () {
    const firstEntry = activeRows.value[0]
    const query = firstEntry ? `?entry=${firstEntry.id}` : ''
    router.push(`/apps/cipher-grid/generator${query}`)
  }

  function openSafety () {
    router.push('/apps/cipher-grid/safety')
  }

  function goHome () {
    router.push('/apps/cipher-grid')
  }
</script>

<style scoped>
.entries-page {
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
    radial-gradient(ellipse at 20% 8%, rgba(201, 151, 58, 0.07) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 20%, rgba(26, 171, 110, 0.04) 0%, transparent 45%),
    repeating-linear-gradient(0deg, transparent, transparent 48px, rgba(201, 151, 58, 0.012) 48px, rgba(201, 151, 58, 0.012) 49px),
    repeating-linear-gradient(90deg, transparent, transparent 48px, rgba(201, 151, 58, 0.012) 48px, rgba(201, 151, 58, 0.012) 49px),
    linear-gradient(180deg, var(--bg-dark) 0%, var(--bg-mid) 32%, #e2e8ee 32%, #edf1f5 100%);
  font-family: 'IBM Plex Sans', 'Avenir Next', 'PingFang SC', sans-serif;
}

.entries-header {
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

.entries-header h1 {
  margin: 0;
  font-family: 'IBM Plex Sans Condensed', 'DIN Condensed', 'PingFang SC', sans-serif;
  font-size: 1.1rem;
}

.title-row { display: flex; align-items: center; gap: 10px; }
.header-actions { display: flex; gap: 8px; flex-wrap: wrap; }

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
  border-color: rgba(201, 151, 58, 0.35);
  transform: translateY(-1px);
}
.action-btn.primary {
  background: linear-gradient(135deg, var(--accent-gold), #a07830);
  color: #fff;
  border-color: transparent;
  box-shadow: 0 4px 14px rgba(160, 120, 48, 0.35);
}
.action-btn.primary:hover {
  box-shadow: 0 6px 20px rgba(160, 120, 48, 0.45);
  transform: translateY(-1px);
}

.entries-layout {
  margin-top: 14px;
  display: grid;
  grid-template-columns: 260px minmax(0, 1fr) 280px;
  gap: 12px;
  align-items: start;
}

/* Group Rail */
.group-rail {
  border-radius: var(--radius-lg);
  background: var(--glass-bg);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid var(--glass-border);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  padding: 14px;
}

.rail-header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-bottom: 10px;
  margin-bottom: 10px;
  border-bottom: 1px solid rgba(201, 151, 58, 0.1);
  color: var(--accent-gold);
  font-size: 12px;
  font-weight: 700;
}

.rail-count {
  margin-left: auto;
  background: rgba(201, 151, 58, 0.08);
  color: var(--accent-gold-light);
  border-radius: 999px;
  padding: 2px 8px;
  font-size: 10px;
}

.rail-list { display: grid; gap: 6px; }

.group-btn {
  border: 1px solid rgba(201, 151, 58, 0.08);
  border-radius: var(--radius-sm);
  background: rgba(7, 13, 26, 0.4);
  padding: 10px 12px;
  text-align: left;
  cursor: pointer;
  font: inherit;
  color: var(--text-primary);
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
  transition: all 0.2s ease;
}
.group-btn:hover {
  border-color: rgba(201, 151, 58, 0.3);
  background: rgba(201, 151, 58, 0.08);
  transform: translateX(2px);
}
.group-btn.active {
  border-color: rgba(201, 151, 58, 0.4);
  background: rgba(201, 151, 58, 0.1);
  box-shadow: 0 0 10px rgba(201, 151, 58, 0.08);
}

.group-btn-left { display: flex; flex-direction: column; gap: 3px; }
.group-btn-right { display: flex; align-items: center; gap: 6px; color: var(--text-muted); }
.group-name { font-weight: 700; font-size: 13px; }
.group-count { font-size: 11px; color: var(--text-muted); }
.risk-pill {
  background: rgba(212, 80, 80, 0.12);
  color: #e07070;
  border-radius: 999px;
  padding: 1px 7px;
  font-size: 10px;
  font-weight: 700;
}

/* Ledger Pane */
.ledger-pane {
  border-radius: var(--radius-lg);
  background: rgba(248, 251, 253, 0.98);
  border: 1px solid rgba(14, 23, 32, 0.12);
  box-shadow: 0 8px 24px rgba(10, 18, 28, 0.15);
  padding: 14px;
  color: #1a1a1a;
}

.toolbar { display: grid; grid-template-columns: 1fr 180px; gap: 8px; margin-bottom: 10px; }

.search-wrap { position: relative; }
.search-icon { position: absolute; left: 12px; top: 50%; transform: translateY(-50%); color: #7a9ab8; pointer-events: none; }

.field-input {
  width: 100%;
  border: 1px solid rgba(20, 40, 70, 0.12);
  border-radius: var(--radius-sm);
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.95);
  color: #142230;
  font-size: 13px;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
  font-family: inherit;
}
.field-input:focus {
  outline: none;
  border-color: rgba(201, 151, 58, 0.4);
  box-shadow: 0 0 0 3px rgba(201, 151, 58, 0.07);
}
.search-input { padding-left: 36px; }

.entry-list { display: grid; gap: 6px; }

.entry-row {
  border: 1px solid rgba(20, 40, 70, 0.08);
  border-radius: var(--radius-sm);
  background: rgba(255, 255, 255, 0.9);
  padding: 12px 14px;
  display: flex;
  gap: 12px;
  align-items: center;
  cursor: pointer;
  font: inherit;
  color: inherit;
  text-align: left;
  transition: all 0.2s ease;
}
.entry-row:hover {
  border-color: rgba(201, 151, 58, 0.25);
  background: rgba(255, 255, 255, 1);
  box-shadow: 0 4px 14px rgba(10, 18, 28, 0.1);
  transform: translateY(-1px);
}

.entry-row.selected {
  border-color: rgba(201, 151, 58, 0.5);
  background: rgba(201, 151, 58, 0.08);
  box-shadow: 0 0 0 2px rgba(201, 151, 58, 0.15), 0 4px 14px rgba(10, 18, 28, 0.1);
}

.entry-main { flex: 1; min-width: 0; }
.entry-title { display: block; font-weight: 700; font-size: 14px; }
.entry-user { display: block; color: #555555; font-size: 12px; margin-top: 2px; }

.entry-meta-col { display: flex; flex-direction: column; gap: 4px; align-items: center; }
.tier-badge {
  border-radius: 999px;
  padding: 3px 8px;
  font-size: 10px;
  font-weight: 700;
}
.tier-high { background: rgba(26, 171, 110, 0.1); color: #167a52; border: 1px solid rgba(26, 171, 110, 0.18); }
.tier-mid { background: rgba(201, 151, 58, 0.1); color: #a07830; border: 1px solid rgba(201, 151, 58, 0.18); }
.due-label { font-size: 11px; color: #666666; }

.entry-risk {
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 10px;
  font-weight: 700;
  white-space: nowrap;
}
.entry-risk.risk-high { background: rgba(212, 80, 80, 0.08); color: #c0392b; border: 1px solid rgba(212, 80, 80, 0.15); }
.entry-risk.risk-medium { background: rgba(201, 151, 58, 0.08); color: #a07830; border: 1px solid rgba(201, 151, 58, 0.15); }
.entry-risk.risk-low { background: rgba(26, 171, 110, 0.07); color: #167a52; border: 1px solid rgba(26, 171, 110, 0.1); }

.entry-arrow { color: #9ab0c2; flex-shrink: 0; opacity: 0; transition: opacity 0.2s, transform 0.2s; }
.entry-row:hover .entry-arrow { opacity: 1; transform: translateX(2px); }

.empty-box {
  margin-top: 20px;
  border: 1px dashed rgba(20, 40, 70, 0.15);
  border-radius: var(--radius-md);
  padding: 32px 20px;
  background: rgba(250, 252, 253, 0.95);
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  color: #5a6b7c;
}
.empty-box p { margin: 0; font-size: 13px; }
.empty-box small { font-size: 11px; color: #7a8b9c; }

.muted { margin: 0; color: #627584; font-size: 12px; }

/* Side Pane */
.side-pane {
  border-radius: var(--radius-lg);
  background: var(--glass-bg);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid var(--glass-border);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.side-section {}
.side-head {
  display: flex;
  align-items: center;
  gap: 7px;
  padding-bottom: 8px;
  margin-bottom: 8px;
  border-bottom: 1px solid rgba(201, 151, 58, 0.08);
  color: var(--text-secondary);
  font-size: 12px;
  font-weight: 700;
}
.side-count {
  margin-left: auto;
  background: rgba(201, 151, 58, 0.08);
  color: var(--accent-gold-light);
  border-radius: 999px;
  padding: 1px 8px;
  font-size: 10px;
}

.side-list { display: grid; gap: 6px; }

.risk-row, .activity-row {
  padding: 10px 12px;
  border-radius: var(--radius-sm);
  background: rgba(7, 13, 26, 0.35);
  border: 1px solid rgba(201, 151, 58, 0.06);
  transition: all 0.2s ease;
}
.risk-row {
  cursor: pointer;
  font: inherit;
  text-align: left;
  color: var(--text-primary);
  width: 100%;
}
.risk-row:hover {
  background: rgba(212, 80, 80, 0.07);
  border-color: rgba(212, 80, 80, 0.15);
  transform: translateX(2px);
}
.risk-row strong, .activity-row strong { display: block; font-size: 13px; color: var(--text-primary); }
.risk-row small, .activity-row small { display: block; color: var(--text-muted); font-size: 11px; margin-top: 2px; }
.activity-row small { color: var(--text-muted); }

.empty-mini {
  text-align: center;
  color: var(--text-muted);
  font-size: 12px;
  padding: 12px 0;
}

@media (max-width: 1280px) {
  .entries-layout { grid-template-columns: 240px minmax(0, 1fr); }
  .side-pane { grid-column: span 2; flex-direction: row; }
}
@media (max-width: 920px) {
  .entries-layout { grid-template-columns: 1fr; }
  .side-pane { grid-column: auto; flex-direction: column; }
  .toolbar { grid-template-columns: 1fr; }
}
@media (max-width: 720px) {
  .entries-page { padding: 10px 10px 86px; }
  .entries-header { flex-direction: column; gap: 8px; }
}
</style>
