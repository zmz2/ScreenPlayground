<template>
  <section class="entry-page" data-testid="cipher-entry-shell">
    <!-- Toast Notification -->
    <div v-if="toastText" class="cipher-toast" :class="`toast-${toastType}`">
      <svg
        v-if="toastType === 'success'"
        fill="none"
        height="16"
        stroke="currentColor"
        stroke-width="2"
        viewBox="0 0 24 24"
        width="16"
      >
        <path d="M20 6L9 17l-5-5" />
      </svg>
      <span>{{ toastText }}</span>
    </div>

    <header class="entry-topbar card dark">
      <button class="ghost-btn" data-testid="cipher-back-root" type="button" @click="goRoot">Back to Password List</button>
      <div>
        <p class="kicker">Password Record Detail</p>
        <h1 data-testid="cipher-entry-title">{{ entry?.title || 'Password record not found' }}</h1>
        <p>{{ groupName }}</p>
      </div>
      <div class="topbar-actions">
        <button class="ghost-btn" data-testid="cipher-open-edit" type="button" @click="openEdit">Edit</button>
        <button class="ghost-btn" data-testid="cipher-open-generator" type="button" @click="openGenerator">Generator</button>
        <button class="ghost-btn" type="button" @click="openSafety">Safety Check</button>
      </div>
    </header>

    <!-- Current Entry Status Bar (Elder Guide) -->
    <div class="entry-status-bar">
      <div class="status-chip">
        <svg
          fill="none"
          height="12"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
          width="12"
        >
          <path d="M20 7h-9M14 17H5M17 17a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM7 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
        </svg>
        <span>{{ entry?.username || '--' }}</span>
      </div>
      <div class="status-sep" />
      <div class="status-chip" :class="entry?.securityTier === 'High Strength' ? 'chip-teal' : 'chip-orange'">
        <svg
          fill="none"
          height="12"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
          width="12"
        >
          <path d="M12 2L4 6v6c0 5.25 3.4 10.15 8 11.85 4.6-1.7 8-6.6 8-11.85V6L12 2z" />
        </svg>
        <span>{{ entry?.securityTier || 'Pending' }}</span>
      </div>
      <div class="status-sep" />
      <div class="status-chip">
        <svg
          fill="none"
          height="12"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
          width="12"
        >
          <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span>{{ dueLabel }}</span>
      </div>
      <div class="status-sep" />
      <div class="status-chip" :class="entry?.favorite ? 'chip-gold' : 'chip-muted'">
        <svg
          fill="none"
          height="12"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
          width="12"
        >
          <path d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
        </svg>
        <span>{{ entry?.favorite ? 'Favorited' : 'Not Favorited' }}</span>
      </div>
    </div>

    <section class="entry-layout">
      <main class="main-col">
        <article class="card detail-card" data-testid="cipher-detail-view">
          <div class="detail-grid">
            <div>
              <p class="kicker">Account</p>
              <strong data-testid="cipher-username-value">{{ entry?.username || '--' }}</strong>
            </div>
            <div>
              <p class="kicker">Password</p>
              <strong class="mono" data-testid="cipher-password-value">{{ displayPassword }}</strong>
            </div>
            <div>
              <p class="kicker">Rotation Remaining</p>
              <strong>{{ dueLabel }}</strong>
            </div>
            <div>
              <p class="kicker">Security Level</p>
              <strong>{{ entry?.securityTier || 'Pending' }}</strong>
            </div>
          </div>

          <div class="detail-actions">
            <div class="strength-meter">
              <div class="strength-bar">
                <div class="strength-fill" :class="passwordStrength.class" :style="{ width: passwordStrength.width }" />
              </div>
              <span class="strength-label" :class="passwordStrength.class">{{ passwordStrength.label }}</span>
            </div>
            <button
              class="ghost-btn"
              data-testid="cipher-copy-username"
              :disabled="copyingUsername"
              type="button"
              @click="copyField('username')"
            >
              <svg
                v-if="copyingUsername"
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
              {{ copyingUsername ? 'Copying...' : 'Copy Username' }}
            </button>
            <button
              class="ghost-btn"
              data-testid="cipher-copy-password"
              :disabled="copyingPassword"
              type="button"
              @click="copyField('password')"
            >
              <svg
                v-if="copyingPassword"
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
              {{ copyingPassword ? 'Copying...' : 'Copy Password' }}
            </button>
            <button class="ghost-btn" data-testid="cipher-reveal-password" type="button" @click="revealPassword">
              {{ isVisible ? `Shown ${revealCountdown}s` : 'Temporarily show for 12s' }}
            </button>
            <button class="ghost-btn" data-testid="cipher-favorite-toggle" type="button" @click="toggleFavorite">
              {{ entry?.favorite ? 'Remove from Favorites' : 'Add to Favorites' }}
            </button>
            <button class="ghost-btn danger" data-testid="cipher-delete-entry" type="button" @click="toggleDelete">
              {{ deleteConfirmOpen ? 'Cancel Delete' : 'Delete Password Record' }}
            </button>
          </div>

          <p v-if="statusMessage" class="status-line">{{ statusMessage }}</p>
        </article>

        <article class="card notes-card">
          <p class="kicker">Notes</p>
          <p class="notes-content">{{ entry?.notes || 'No notes.' }}</p>
        </article>

        <article class="card history-card">
          <div class="card-head">
            <div>
              <p class="kicker">Operation History</p>
              <h3>Recent Actions</h3>
            </div>
            <span class="muted">{{ entryActivities.length }} items</span>
          </div>
          <div class="history-list">
            <article v-for="item in entryActivities" :key="item.id" class="history-row">
              <strong>{{ item.title }}</strong>
              <p>{{ item.detail }}</p>
              <small>{{ formatTimestamp(item.createdAt) }}</small>
            </article>
            <p v-if="entryActivities.length === 0" class="muted">This password record has no operation history yet.</p>
          </div>
        </article>
      </main>

      <aside class="card side-col">
        <div class="card-head">
          <div>
            <p class="kicker">Security Status</p>
            <h3>Risk Tags</h3>
          </div>
        </div>
        <div class="tag-list">
          <span v-for="badge in riskBadges" :key="badge" class="tag">{{ badge }}</span>
        </div>
        <ul class="facts">
          <li>Storage Slot: {{ entry?.storageSlot || 'Not set' }}</li>
          <li>2FA: {{ entry?.twoFactorMode || 'Not set' }}</li>
          <li>Last Copied: {{ formatTimestamp(entry?.lastCopiedAt) }}</li>
          <li>Last Opened: {{ formatTimestamp(entry?.lastOpenedAt) }}</li>
        </ul>
        <button class="ghost-btn" data-testid="cipher-open-safety" type="button" @click="openSafety">
          Go to Safety Check
        </button>
      </aside>
    </section>

    <section v-if="deleteConfirmOpen" class="card delete-card">
      <p>Confirm deleting the current password record? This will be written to audit history.</p>
      <div class="detail-actions">
        <button class="ghost-btn danger" type="button" @click="deleteEntry">Confirm Delete</button>
        <button class="ghost-btn" type="button" @click="deleteConfirmOpen = false">Cancel</button>
      </div>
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

  const deleteConfirmOpen = ref(false)
  const statusMessage = ref('')
  const toastText = ref('')
  const toastType = ref('success')
  let toastTimer = null
  const tick = ref(Date.now())
  const copyingUsername = ref(false)
  const copyingPassword = ref(false)

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }
  const currentId = ref('')

  const entry = computed(() => store.entries.find(item => item.id === currentId.value) || null)

  const passwordStrength = computed(() => {
    const pwd = String(entry.value?.password || '')
    if (!pwd) return { label: 'Not Set', class: 'strength-weak', width: '10%' }
    const len = pwd.length
    let score = 0
    if (len >= 16) score += 2
    else if (len >= 12) score += 1
    else if (len < 8) score -= 1
    if (/[A-Z]/.test(pwd)) score += 1
    if (/[a-z]/.test(pwd)) score += 1
    if (/[0-9]/.test(pwd)) score += 1
    if (/[^A-Za-z0-9]/.test(pwd)) score += 2
    if (score >= 6) return { label: 'Extremely Strong', class: 'strength-strong', width: '100%' }
    if (score >= 4) return { label: 'Strong', class: 'strength-good', width: '72%' }
    if (score >= 2) return { label: 'Medium', class: 'strength-fair', width: '48%' }
    return { label: 'Weak', class: 'strength-weak', width: '24%' }
  })
  const groupName = computed(() => {
    const group = store.groups.find(item => item.id === entry.value?.groupId)
    return group?.name || 'Uncategorized'
  })
  const entryRisk = computed(() => store.securityInsights.byEntryId[currentId.value] || {
    badges: [],
    dueInDays: 0,
  })
  const riskBadges = computed(() => entryRisk.value.badges.length > 0 ? entryRisk.value.badges : ['Protected'])
  const isVisible = computed(() => store.isEntryTemporarilyVisible(currentId.value))
  const revealCountdown = computed(() => {
    if (!isVisible.value) return 0
    const untilTs = new Date(store.revealState.visibleUntil || '').getTime()
    return Math.max(0, Math.ceil((untilTs - tick.value) / 1000))
  })
  const displayPassword = computed(() => {
    const password = String(entry.value?.password || '')
    if (!password) return '--'
    if (isVisible.value) return password
    return `${password.length} characters · ending ${password.slice(-4)}`
  })
  const dueLabel = computed(() => {
    if (!entry.value?.password) return 'Not set'
    const days = Number(entryRisk.value.dueInDays || 0)
    if (days <= 0) return 'Expired'
    return `${days} days`
  })
  const entryActivities = computed(() => store.activityLog
    .filter(item => item.entryId === currentId.value)
    .slice(0, 8))

  let timer = null

  onMounted(async () => {
    await store.bootstrap()
    if (!store.security.unlocked) {
      router.replace('/apps/cipher-grid')
      return
    }
    syncEntry()
    timer = setInterval(() => {
      tick.value = Date.now()
      if (!isVisible.value && store.revealState.entryId === currentId.value) {
        store.hideReveal()
      }
    }, 1000)
  })

  onBeforeUnmount(() => {
    if (timer) clearInterval(timer)
  })

  watch(() => route.params.id, syncEntry)

  function syncEntry () {
    const id = String(route.params.id || '')
    if (!id) {
      router.replace('/apps/cipher-grid')
      return
    }
    const opened = store.openEntry(id)
    if (!opened) {
      router.replace('/apps/cipher-grid')
      return
    }
    currentId.value = opened.id
    store.markEntryViewed()
    deleteConfirmOpen.value = false
    statusMessage.value = ''
  }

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

  function goRoot () {
    router.push('/apps/cipher-grid')
  }

  function openEdit () {
    if (!currentId.value) return
    router.push(`/apps/cipher-grid/compose/${currentId.value}`)
  }

  function openGenerator () {
    router.push(`/apps/cipher-grid/generator?entry=${currentId.value}`)
  }

  function openSafety () {
    router.push(`/apps/cipher-grid/safety?entry=${currentId.value}`)
  }

  function toggleDelete () {
    deleteConfirmOpen.value = !deleteConfirmOpen.value
  }

  function deleteEntry () {
    if (!currentId.value) return
    const removed = store.deleteEntry(currentId.value)
    if (!removed) return
    goRoot()
  }

  function toggleFavorite () {
    if (!currentId.value) return
    store.toggleFavorite(currentId.value)
  }

  async function copyField (field) {
    if (!currentId.value) return
    if (field === 'username') copyingUsername.value = true
    else copyingPassword.value = true
    await store.copyField(currentId.value, field)
    copyingUsername.value = false
    copyingPassword.value = false
    const label = field === 'username' ? 'Username' : 'Password'
    showToast(`${label} copied to clipboard`, 'success')
    statusMessage.value = field === 'username' ? 'Username copied.' : 'Password copied.'
  }

  async function revealPassword () {
    if (!currentId.value) return
    await store.revealTemporarily(currentId.value, 12)
  }
</script>

<style scoped>
.entry-page {
  --bg-dark: #070d1a;
  --bg-mid: #0c1526;
  --accent-gold: #c9973a;
  --accent-gold-light: #e8b95c;
  --accent-teal: #1aab6e;
  --accent-red: #d45050;
  --text-primary: #e4ecf7;
  --text-secondary: #7a90a8;
  --text-muted: #3f5470;
  --radius-md: 16px;
  min-height: calc(100vh - 24px);
  padding: 16px 16px 110px;
  color: #172434;
  background:
    radial-gradient(ellipse at 85% 5%, rgba(40, 70, 120, 0.3) 0%, transparent 50%),
    radial-gradient(ellipse at 15% 12%, rgba(20, 50, 90, 0.2) 0%, transparent 45%),
    repeating-linear-gradient(
      0deg,
      transparent,
      transparent 40px,
      rgba(91, 150, 232, 0.015) 40px,
      rgba(91, 150, 232, 0.015) 41px
    ),
    repeating-linear-gradient(
      90deg,
      transparent,
      transparent 40px,
      rgba(91, 150, 232, 0.015) 40px,
      rgba(91, 150, 232, 0.015) 41px
    ),
    linear-gradient(180deg, #060e18 0%, #0d1a28 36%, #e2e8ee 36%, #edf1f5 100%);
  font-family: 'IBM Plex Sans', 'Avenir Next', 'PingFang SC', sans-serif;
}

.card {
  border-radius: 20px;
  border: 1px solid rgba(14, 23, 32, 0.12);
  box-shadow: 0 16px 40px rgba(10, 18, 28, 0.18), 0 4px 12px rgba(10, 18, 28, 0.08);
  background: rgba(248, 251, 253, 0.97);
  padding: 16px;
}

.entry-topbar {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
}

.entry-topbar.dark {
  background: rgba(6, 12, 22, 0.92);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  color: #e7eef4;
  border-color: rgba(20, 40, 70, 0.2);
}

.entry-topbar h1,
.card h3 {
  margin: 0;
  font-family: 'IBM Plex Sans Condensed', 'DIN Condensed', 'PingFang SC', sans-serif;
}

.kicker {
  margin: 0 0 6px;
  font-size: 11px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #8397a7;
}

.entry-topbar p {
  margin: 6px 0 0;
  color: #c8d4de;
}

.topbar-actions,
.detail-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.entry-layout {
  margin-top: 14px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 14px;
  align-items: start;
}

.main-col {
  display: grid;
  gap: 12px;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  padding: 16px;
  background: rgba(10, 18, 28, 0.03);
  border-radius: 14px;
  border: 1px solid rgba(20, 40, 70, 0.08);
}

.detail-grid > div {
  padding: 10px;
  background: rgba(255, 255, 255, 0.7);
  border-radius: 12px;
  border: 1px solid rgba(20, 40, 70, 0.06);
}

.detail-grid strong {
  display: block;
  margin-top: 4px;
  font-size: 15px;
}

.mono {
  font-family: 'IBM Plex Mono', 'SFMono-Regular', 'Menlo', monospace;
}

.detail-actions {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.strength-meter {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 4px;
}

.strength-bar {
  flex: 1;
  height: 7px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.08);
  border: 1px solid rgba(61, 125, 232, 0.1);
  overflow: hidden;
}

.strength-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.4s ease, background 0.4s ease;
}

.strength-fill.strength-weak { background: linear-gradient(90deg, #e05555, #f07070); }
.strength-fill.strength-fair { background: linear-gradient(90deg, #e09040, #f0a850); }
.strength-fill.strength-good { background: linear-gradient(90deg, #3d7de8, #5b9be8); }
.strength-fill.strength-strong {
  background: linear-gradient(90deg, #2eb88a, #3dd4a0, #2eb88a);
  background-size: 200% 100%;
  animation: strength-shimmer 2s ease-in-out infinite;
}

.strength-label {
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.05em;
  min-width: 44px;
  text-align: right;
}

.strength-label.strength-weak { color: #e05555; }
.strength-label.strength-fair { color: #e09040; }
.strength-label.strength-good { color: #5b9be8; }
.strength-label.strength-strong { color: #2eb88a; }

@keyframes strength-shimmer {
  0% { background-position: 0% 0%; }
  100% { background-position: 200% 0%; }
}

.notes-content,
.status-line,
.muted,
.history-row p {
  margin: 0;
  color: #586878;
  line-height: 1.55;
}

.card-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid rgba(20, 40, 70, 0.08);
}

.history-list {
  margin-top: 10px;
  display: grid;
  gap: 6px;
}

.history-row {
  padding: 11px 14px;
  border-radius: 14px;
  background: rgba(10, 18, 28, 0.04);
  border: 1px solid rgba(20, 40, 70, 0.07);
}

.history-row strong {
  display: block;
}

.history-row small {
  color: #70818f;
  font-size: 11px;
}

.side-col {
  display: grid;
  gap: 12px;
}

.tag-list {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.tag {
  padding: 5px 10px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  background: rgba(61, 125, 232, 0.1);
  color: #2a5cb0;
  border: 1px solid rgba(61, 125, 232, 0.15);
}

.facts {
  margin: 0;
  padding-left: 18px;
  color: #556575;
  line-height: 1.9;
}

.ghost-btn {
  border: none;
  border-radius: 999px;
  padding: 9px 14px;
  cursor: pointer;
  font: inherit;
  background: rgba(12, 22, 31, 0.08);
  color: inherit;
  min-height: 44px;
  min-width: 44px;
  transition: box-shadow 0.2s ease, background 0.2s ease, transform 0.15s ease;
}

.ghost-btn:hover {
  background: rgba(12, 22, 31, 0.14);
  box-shadow: 0 2px 10px rgba(10, 18, 28, 0.14);
  transform: translateY(-1px);
}

.ghost-btn:focus-visible {
  outline: 2px solid rgba(91, 150, 232, 0.6);
  outline-offset: 2px;
}

.ghost-btn.danger {
  background: rgba(224, 85, 85, 0.12);
  color: #c0392b;
  border: 1px solid rgba(224, 85, 85, 0.2);
}

.ghost-btn.danger:hover {
  background: rgba(224, 85, 85, 0.2);
  box-shadow: 0 4px 14px rgba(224, 85, 85, 0.2);
}

.delete-card {
  margin-top: 14px;
}

@media (max-width: 1080px) {
  .entry-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 800px) {
  .entry-topbar,
  .detail-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .entry-page {
    padding: 10px 10px 88px;
  }
}

/* ===== Entry Status Bar (Elder Guide) ===== */
.entry-status-bar {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 18px;
  margin-top: 10px;
  border-radius: var(--radius-md);
  background: rgba(7, 13, 26, 0.88);
  backdrop-filter: blur(16px);
  -webkit-backdrop-filter: blur(16px);
  border: 1px solid rgba(201, 151, 58, 0.16);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.3);
  overflow-x: auto;
  white-space: nowrap;
}

.status-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  font-weight: 600;
  color: var(--text-secondary);
  flex-shrink: 0;
}

.status-chip.chip-teal { color: var(--accent-teal); }
.status-chip.chip-orange { color: var(--accent-gold-light); }
.status-chip.chip-gold { color: var(--accent-gold-light); }
.status-chip.chip-muted { color: var(--text-muted); }

.status-sep {
  width: 1px;
  height: 16px;
  background: rgba(201, 151, 58, 0.15);
  flex-shrink: 0;
}

/* ===== Toast Notification ===== */
.cipher-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 20px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  animation: cipher-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 32px rgba(10, 18, 28, 0.25);
  text-align: center;
  max-width: 90vw;
  display: flex;
  align-items: center;
  gap: 8px;
}

.toast-success {
  background: linear-gradient(145deg, #5b63d4 0%, #4748b8 100%);
  color: #fff;
  border: 1px solid rgba(91, 150, 232, 0.3);
}

.toast-error {
  background: linear-gradient(145deg, #c0392b 0%, #962d22 100%);
  color: #fff;
  border: 1px solid rgba(224, 85, 85, 0.3);
}

@keyframes cipher-toast-in {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
.spin { animation: spin 1s linear infinite; }
.ghost-btn:disabled { opacity: 0.6; cursor: not-allowed; }
</style>
