<template>
  <section class="vault-home" data-testid="cipher-shell">
    <!-- ─── Top Bar ─── -->
    <header class="topbar">
      <div class="topbar-brand">
        <div class="brand-shield">
          <svg
            fill="none"
            height="18"
            stroke="currentColor"
            stroke-width="1.8"
            viewBox="0 0 24 24"
            width="18"
          >
            <path d="M12 2L4 6v6c0 5.25 3.4 10.15 8 11.85 4.6-1.7 8-6.6 8-11.85V6L12 2z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
        </div>
        <div>
          <p class="kicker">{{ store.security.unlocked ? 'Security Overview' : 'Password Vault' }}</p>
          <h1>{{ store.security.unlocked ? 'Vault Dashboard' : 'Unlock Vault' }}</h1>
        </div>
      </div>
      <div class="topbar-actions">
        <button
          v-if="store.security.unlocked"
          class="lock-btn"
          data-testid="cipher-lock-vault"
          type="button"
          @click="lockVault"
        >
          <svg
            fill="none"
            height="14"
            stroke="currentColor"
            stroke-width="2"
            viewBox="0 0 24 24"
            width="14"
          >
            <rect
              height="11"
              rx="2"
              ry="2"
              width="18"
              x="3"
              y="11"
            />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          Lock
        </button>
        <span class="state-indicator" :class="store.security.unlocked ? 'unlocked' : 'locked'">
          <span class="state-dot" />
          {{ store.security.unlocked ? 'Unlocked' : 'Locked' }}
        </span>
      </div>
    </header>

    <!-- ─── Lock Screen ─── -->
    <section v-if="!store.security.unlocked" class="locked-layout">
      <!-- Brand background accent -->
      <div class="brand-bg-accent" />

      <!-- Glass shield emblem -->
      <div class="vault-emblem">
        <div class="emblem-outer">
          <div class="emblem-ring">
            <div class="emblem-inner">
              <svg
                fill="none"
                height="44"
                stroke="currentColor"
                stroke-width="1.5"
                viewBox="0 0 24 24"
                width="44"
              >
                <path d="M12 2L4 6v6c0 5.25 3.4 10.15 8 11.85 4.6-1.7 8-6.6 8-11.85V6L12 2z" />
                <path d="M9 12l2 2 4-4" />
              </svg>
            </div>
          </div>
          <div class="emblem-glow" />
        </div>
        <p class="vault-tagline">Your Digital Asset Vault</p>
        <div class="vault-sub">Secure · Encrypted · Reliable</div>
      </div>

      <!-- Glassmorphic unlock card -->
      <article class="card unlock-card">
        <div class="unlock-header">
          <div class="unlock-icon">
            <svg
              fill="none"
              height="20"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="20"
            >
              <rect
                height="11"
                rx="2"
                ry="2"
                width="18"
                x="3"
                y="11"
              />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
          </div>
          <div>
            <h2>Unlock Vault</h2>
            <p class="unlock-hint">Enter master password to access your password records</p>
          </div>
        </div>

        <label class="field" for="cipher-unlock-input">
          <span class="field-label">Master Password</span>
          <div class="input-wrap">
            <svg
              class="input-icon"
              fill="none"
              height="17"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="17"
            >
              <rect
                height="11"
                rx="2"
                ry="2"
                width="18"
                x="3"
                y="11"
              />
              <path d="M7 11V7a5 5 0 0 1 10 0v4" />
            </svg>
            <input
              id="cipher-unlock-input"
              v-model="passcode"
              autocomplete="off"
              class="field-input mono"
              data-testid="cipher-unlock-input"
              maxlength="32"
              placeholder="Enter master password"
              :type="showPass ? 'text' : 'password'"
              @keydown.enter.prevent="submitUnlock"
            >
            <button class="input-toggle" type="button" @click="showPass = !showPass">
              <svg
                v-if="!showPass"
                fill="none"
                height="16"
                stroke="currentColor"
                stroke-width="2"
                viewBox="0 0 24 24"
                width="16"
              >
                <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
              <svg
                v-else
                fill="none"
                height="16"
                stroke="currentColor"
                stroke-width="2"
                viewBox="0 0 24 24"
                width="16"
              >
                <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                <line x1="1" x2="23" y1="1" y2="23" />
              </svg>
            </button>
          </div>
        </label>

        <button
          class="primary-btn"
          data-testid="cipher-unlock-submit"
          :disabled="store.lockRemainingSec > 0 || unlocking"
          type="button"
          @click="submitUnlock"
        >
          <svg
            v-if="!unlocking"
            fill="none"
            height="16"
            stroke="currentColor"
            stroke-width="2"
            viewBox="0 0 24 24"
            width="16"
          >
            <path d="M12 2L4 6v6c0 5.25 3.4 10.15 8 11.85 4.6-1.7 8-6.6 8-11.85V6L12 2z" />
          </svg>
          <svg
            v-else
            class="spin"
            fill="none"
            height="16"
            stroke="currentColor"
            stroke-width="2"
            viewBox="0 0 24 24"
            width="16"
          >
            <path d="M12 2v4M12 18v4M4.93 4.93l2.83 2.83M16.24 16.24l2.83 2.83M2 12h4M18 12h4M4.93 19.07l2.83-2.83M16.24 7.76l2.83-2.83" />
          </svg>
          {{ store.lockRemainingSec > 0 ? `Locked (${store.lockRemainingSec}s)` : unlocking ? 'Unlocking...' : 'Unlock Vault' }}
        </button>

        <div v-if="store.lockRemainingSec > 0" class="warn-box" data-testid="cipher-lock-warning">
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
          Please try again in {{ store.lockRemainingSec }} seconds.
        </div>
        <div v-else-if="unlockError" class="warn-box error">{{ unlockError }}</div>
      </article>

      <div class="demo-hint">
        <svg
          fill="none"
          height="12"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
          width="12"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" x2="12" y1="8" y2="12" />
          <line x1="12" x2="12.01" y1="16" y2="16" />
        </svg>
        Demo password: <strong>246810</strong>
      </div>
    </section>

    <!-- ─── Home Dashboard ─── -->
    <section v-else class="unlocked-layout">
      <!-- Feature Intro (Newbie Guide) -->
      <div aria-label="Feature Introduction" class="feature-intro" role="region">
        <div class="intro-step">
          <div class="intro-icon intro-icon-gold">
            <svg
              fill="none"
              height="18"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="18"
            >
              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <div>
            <strong>View Accounts</strong>
            <p>Browse, search and manage all password records by group</p>
          </div>
        </div>
        <div aria-hidden="true" class="intro-arrow">
          <svg
            fill="none"
            height="14"
            stroke="currentColor"
            stroke-width="2"
            viewBox="0 0 24 24"
            width="14"
          ><polyline points="9 18 15 12 9 6" /></svg>
        </div>
        <div class="intro-step">
          <div class="intro-icon intro-icon-teal">
            <svg
              fill="none"
              height="18"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="18"
            >
              <path d="M15 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm-3 11.5V14l-3-3 3-3v2.5m0-2.5L7 10m5 8l3 3 3-3m-3-3v4" />
            </svg>
          </div>
          <div>
            <strong>Generate Passwords</strong>
            <p>Generate strong passwords and apply to target accounts with one click</p>
          </div>
        </div>
        <div aria-hidden="true" class="intro-arrow">
          <svg
            fill="none"
            height="14"
            stroke="currentColor"
            stroke-width="2"
            viewBox="0 0 24 24"
            width="14"
          ><polyline points="9 18 15 12 9 6" /></svg>
        </div>
        <div class="intro-step">
          <div class="intro-icon intro-icon-red">
            <svg
              fill="none"
              height="18"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="18"
            >
              <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <div>
            <strong>Safety Check</strong>
            <p>Quickly identify weak passwords, reused passwords and expiration warnings</p>
          </div>
        </div>
      </div>

      <!-- Hero greeting -->
      <div class="hero-greeting">
        <div class="greeting-icon">
          <svg
            fill="none"
            height="28"
            stroke="currentColor"
            stroke-width="2"
            viewBox="0 0 24 24"
            width="28"
          >
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
        </div>
        <div>
          <h2 class="greeting-title">Vault Unlocked</h2>
          <p class="greeting-sub">{{ store.sessionMeta.vaultLocation || 'Secure Folder' }} · {{ store.totalEntryCount }} password records</p>
        </div>
      </div>

      <!-- Summary cards -->
      <section class="summary-grid">
        <article class="card summary-card accent-gold" @click="openSafety">
          <div class="card-accent-bar" />
          <div class="card-icon">
            <svg
              fill="none"
              height="24"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="24"
            >
              <path d="M20 7h-9M14 17H5M17 17a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM7 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
            </svg>
          </div>
          <small>Saved Password Records</small>
          <strong>{{ store.totalEntryCount }}</strong>
          <p>Current group: {{ store.selectedGroupInsights.groupName }}</p>
          <div class="card-arrow">
            <svg
              fill="none"
              height="14"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="14"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </div>
        </article>
        <article class="card summary-card accent-red" @click="openSafety">
          <div class="card-accent-bar" />
          <div class="card-icon">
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
          <small>Needs Attention</small>
          <strong>{{ store.highRiskEntries.length }}</strong>
          <p>Weak / Reused / Expiring Soon</p>
          <div class="card-arrow">
            <svg
              fill="none"
              height="14"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="14"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </div>
        </article>
        <article class="card summary-card accent-teal">
          <div class="card-accent-bar" />
          <div class="card-icon">
            <svg
              fill="none"
              height="24"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="24"
            >
              <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <small>Recent Operations</small>
          <strong>{{ store.recentActivities.length }}</strong>
          <p>View recent vault operation records</p>
          <div class="card-arrow">
            <svg
              fill="none"
              height="14"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="14"
            >
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </div>
        </article>
      </section>

      <!-- Route cards -->
      <section class="route-grid">
        <button class="card route-card" type="button" @click="openEntries()">
          <div class="route-icon">
            <svg
              fill="none"
              height="26"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="26"
            >
              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <strong>All Password Records</strong>
          <span>Browse, search and manage all your account passwords by group</span>
          <div class="route-badge">{{ store.totalEntryCount }} items</div>
        </button>
        <button class="card route-card" type="button" @click="openGenerator()">
          <div class="route-icon route-icon-teal">
            <svg
              fill="none"
              height="26"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="26"
            >
              <path d="M15 7a2 2 0 1 1-4 0 2 2 0 0 1 4 0zm-3 11.5V14l-3-3 3-3v2.5m0-2.5L7 10m5 8l3 3 3-3m-3-3v4" />
            </svg>
          </div>
          <strong>Generate Passwords</strong>
          <span>Create secure high-strength passwords to protect your accounts</span>
          <div class="route-badge teal">{{ store.generatedCount }} items</div>
        </button>
        <button class="card route-card" type="button" @click="openSafety()">
          <div class="route-icon route-icon-red">
            <svg
              fill="none"
              height="26"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="26"
            >
              <path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <strong>Safety Check</strong>
          <span>Detect weak passwords, reused passwords and expiring password records</span>
          <div v-if="store.highRiskEntries.length > 0" class="route-badge orange">{{ store.highRiskEntries.length }} items</div>
        </button>
        <button class="card route-card" type="button" @click="openPage('/apps/cipher-grid/strength')">
          <div class="route-icon route-icon-gold">
            <svg
              fill="none"
              height="26"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="26"
            ><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="M9 12l2 2 4-4" /></svg>
          </div>
          <strong>Strength Detection</strong>
          <span>Analyze the strength of all passwords and find weak passwords that need improvement</span>
        </button>
        <button class="card route-card" type="button" @click="openPage('/apps/cipher-grid/secure-notes')">
          <div class="route-icon route-icon-blue">
            <svg
              fill="none"
              height="26"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="26"
            ><path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" x2="8" y1="13" y2="13" /><line x1="16" x2="8" y1="17" y2="17" /></svg>
          </div>
          <strong>Encrypted Notes</strong>
          <span>Securely store and categorize your sensitive information and notes</span>
        </button>
        <button class="card route-card" type="button" @click="openPage('/apps/cipher-grid/audit')">
          <div class="route-icon route-icon-purple">
            <svg
              fill="none"
              height="26"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="26"
            ><path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" /></svg>
          </div>
          <strong>Audit Report</strong>
          <span>Generate a comprehensive security audit report to understand overall security status</span>
        </button>
      </section>

      <!-- Groups card -->
      <article class="card groups-card">
        <header>
          <div class="group-header-left">
            <svg
              fill="none"
              height="16"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="16"
            >
              <path d="M4 6h16M4 10h16M4 14h16M4 18h16" />
            </svg>
            <strong>Password Groups</strong>
          </div>
          <span class="group-count-badge">{{ store.vaultSections.length }} groups</span>
        </header>
        <div class="group-list">
          <button
            v-for="section in store.vaultSections"
            :key="section.id"
            class="group-row"
            :data-testid="`cipher-group-${section.id}`"
            type="button"
            @click="openEntries(section.id)"
          >
            <div class="group-row-left">
              <span class="group-name">{{ section.name }}</span>
              <span class="group-meta">{{ section.entryCount }} password records</span>
            </div>
            <div class="group-row-right">
              <span v-if="section.riskCount > 0" class="risk-chip">{{ section.riskCount }} need attention</span>
              <svg
                fill="none"
                height="14"
                stroke="currentColor"
                stroke-width="2"
                viewBox="0 0 24 24"
                width="14"
              >
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </div>
          </button>
        </div>
      </article>

      <CipherTabBar v-if="store.security.unlocked" active-tab="home" />
    </section>
  </section>
</template>

<script setup>
  import CipherTabBar from '@/apps/cipher-grid/components/CipherTabBar.vue'
  import { useCipherGridStore } from '@/apps/cipher-grid/stores/cipherGrid'

  const router = useRouter()
  const store = useCipherGridStore()

  const passcode = ref('246810')
  const unlockError = ref('')
  const showPass = ref(false)
  const unlocking = ref(false)

  onMounted(async () => {
    await store.bootstrap()
    if (store.security.unlocked) {
      store.markRootViewed()
    }
  })

  watch(() => store.security.unlocked, unlocked => {
    if (unlocked) {
      unlockError.value = ''
      store.markRootViewed()
    }
  })

  async function submitUnlock () {
    unlockError.value = ''
    unlocking.value = true
    const result = await store.unlockVault(passcode.value)
    unlocking.value = false
    if (result.ok) {
      passcode.value = ''
      return
    }
    unlockError.value = result.reason === 'locked' ? 'Currently in lockout window.' : 'Incorrect password.'
  }

  async function lockVault () {
    await store.lockVault()
  }

  function openEntries (groupId = '') {
    if (groupId) {
      store.setSelectedGroup(groupId)
      router.push(`/apps/cipher-grid/entries?group=${groupId}`)
      return
    }
    router.push('/apps/cipher-grid/entries')
  }

  function openGenerator () {
    router.push('/apps/cipher-grid/generator')
  }

  function openSafety () {
    router.push('/apps/cipher-grid/safety')
  }

  function openPage (path) {
    router.push(path)
  }
</script>

<style scoped>
/* ── Variables ── */
.vault-home {
  --bg-dark: #070d1a;
  --bg-mid: #0c1526;
  --bg-card: rgba(10, 18, 32, 0.9);
  --accent-gold: #c9973a;
  --accent-gold-light: #e8b95c;
  --accent-gold-dim: rgba(201, 151, 58, 0.15);
  --accent-teal: #1aab6e;
  --accent-red: #d45050;
  --text-primary: #e4ecf7;
  --text-secondary: #7a90a8;
  --text-muted: #3f5470;
  --border-subtle: rgba(201, 151, 58, 0.1);
  --glass-bg: rgba(7, 13, 26, 0.82);
  --glass-border: rgba(201, 151, 58, 0.18);
  --radius-lg: 20px;
  --radius-md: 16px;
  --radius-sm: 12px;
  min-height: calc(100vh - 24px);
  padding: 16px 16px 100px;
  color: var(--text-primary);
  background:
    radial-gradient(ellipse at 20% 8%, rgba(201, 151, 58, 0.07) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 20%, rgba(26, 171, 110, 0.04) 0%, transparent 45%),
    repeating-linear-gradient(
      0deg, transparent, transparent 48px,
      rgba(201, 151, 58, 0.015) 48px, rgba(201, 151, 58, 0.015) 49px
    ),
    repeating-linear-gradient(
      90deg, transparent, transparent 48px,
      rgba(201, 151, 58, 0.015) 48px, rgba(201, 151, 58, 0.015) 49px
    ),
    linear-gradient(180deg, var(--bg-dark) 0%, var(--bg-mid) 48%, #e2e8ee 48%, #edf1f5 100%);
  font-family: 'IBM Plex Sans', 'Avenir Next', 'PingFang SC', sans-serif;
}

/* ── Top Bar ── */
.topbar {
  border-radius: var(--radius-lg);
  border: 1px solid var(--glass-border);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5), 0 2px 8px rgba(0, 0, 0, 0.2);
  background: var(--glass-bg);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  padding: 14px 20px;
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: center;
}

.topbar-brand { display: flex; align-items: center; gap: 12px; }

.brand-shield {
  width: 38px;
  height: 38px;
  border-radius: 10px;
  background: linear-gradient(145deg, rgba(201, 151, 58, 0.25), rgba(201, 151, 58, 0.08));
  border: 1px solid rgba(201, 151, 58, 0.35);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--accent-gold-light);
  box-shadow: 0 0 16px rgba(201, 151, 58, 0.15);
}

.kicker {
  margin: 0 0 4px;
  font-size: 10px;
  letter-spacing: 0.25em;
  text-transform: uppercase;
  color: #a0b0c0;
}

.topbar h1 {
  margin: 0;
  font-family: 'IBM Plex Sans Condensed', 'DIN Condensed', 'PingFang SC', sans-serif;
  font-size: 1.15rem;
  font-weight: 700;
  color: #e4ecf7;
}

.topbar-actions { display: flex; gap: 10px; align-items: center; }

.state-indicator {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 0;
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  border: none;
  background: transparent;
}

.state-indicator .state-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  animation: pulse-dot 2.2s ease-in-out infinite;
}

.state-indicator.locked {
  color: #ffb3b3;
}
.state-indicator.locked .state-dot { background: var(--accent-red); }

.state-indicator.unlocked {
  color: #5aedb0;
}
.state-indicator.unlocked .state-dot { background: var(--accent-teal); box-shadow: 0 0 6px var(--accent-teal); }

@keyframes pulse-dot {
  0%, 100% { opacity: 1; transform: scale(1); }
  50% { opacity: 0.55; transform: scale(0.82); }
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
.spin { animation: spin 1s linear infinite; }

.lock-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 7px 14px;
  border-radius: 999px;
  border: 1px solid rgba(212, 80, 80, 0.25);
  background: rgba(212, 80, 80, 0.08);
  color: #ffb3b3;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
  min-height: 34px;
}
.lock-btn:hover {
  background: rgba(212, 80, 80, 0.15);
  box-shadow: 0 0 10px rgba(212, 80, 80, 0.15);
  transform: translateY(-1px);
}

/* ── Lock Screen ── */
.brand-bg-accent {
  position: absolute;
  top: -60px;
  left: 50%;
  transform: translateX(-50%);
  width: 320px;
  height: 320px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(201, 151, 58, 0.08) 0%, transparent 70%);
  pointer-events: none;
  z-index: 0;
}

.locked-layout > *:not(.brand-bg-accent) {
  position: relative;
  z-index: 1;
}

.locked-layout {
  position: relative;
  margin-top: 16px;
  max-width: 440px;
  margin-left: auto;
  margin-right: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  min-height: 60vh;
  justify-content: center;
  gap: 20px;
}

.vault-emblem {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
}

.emblem-outer {
  position: relative;
  width: 108px;
  height: 108px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.emblem-glow {
  position: absolute;
  inset: -14px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(201, 151, 58, 0.06) 0%, transparent 70%);
}

.emblem-ring {
  width: 104px;
  height: 104px;
  border-radius: 50%;
  background: linear-gradient(145deg, rgba(201, 151, 58, 0.15), rgba(120, 80, 20, 0.08));
  border: 2px solid rgba(201, 151, 58, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow:
    0 0 0 4px rgba(201, 151, 58, 0.06),
    0 4px 16px rgba(0, 0, 0, 0.3);
}

.emblem-inner {
  width: 76px;
  height: 76px;
  border-radius: 50%;
  background: linear-gradient(145deg, rgba(201, 151, 58, 0.12), rgba(100, 70, 20, 0.08));
  border: 1px solid rgba(201, 151, 58, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
}

.emblem-inner svg {
  color: var(--accent-gold-light);
}

.vault-tagline {
  margin: 0;
  font-size: 11px;
  letter-spacing: 0.3em;
  color: #a0b0c0;
  text-transform: uppercase;
  font-weight: 500;
}

.vault-sub {
  margin: -6px 0 0;
  font-size: 10px;
  letter-spacing: 0.15em;
  color: #7a90a8;
}

/* Unlock Card - Glassmorphism */
.unlock-card {
  width: 100%;
  border-radius: var(--radius-lg);
  background: var(--glass-bg);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border: 1px solid var(--glass-border);
  box-shadow:
    0 16px 48px rgba(0, 0, 0, 0.5),
    0 0 0 1px rgba(201, 151, 58, 0.04) inset,
    inset 0 1px 0 rgba(255, 255, 255, 0.04);
  padding: 24px 20px;
  color: var(--text-primary);
}

.unlock-header {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 20px;
}

.unlock-icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: linear-gradient(145deg, rgba(201, 151, 58, 0.2), rgba(201, 151, 58, 0.08));
  border: 1px solid rgba(201, 151, 58, 0.3);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--accent-gold-light);
  flex-shrink: 0;
  box-shadow:
    0 0 16px rgba(201, 151, 58, 0.15),
    inset 0 1px 0 rgba(255, 255, 255, 0.08);
}

.unlock-header h2 {
  margin: 0 0 4px;
  font-family: 'IBM Plex Sans Condensed', 'DIN Condensed', 'PingFang SC', sans-serif;
  font-size: 1.2rem;
  font-weight: 700;
  color: #e4ecf7;
}

.unlock-hint {
  margin: 0;
  font-size: 12px;
  color: #a0b0c0;
}

.field {
  display: grid;
  gap: 8px;
  margin-bottom: 14px;
}

.field-label {
  font-size: 12px;
  font-weight: 600;
  color: #a0b0c0;
  letter-spacing: 0.05em;
}

.input-wrap {
  position: relative;
  display: flex;
  align-items: center;
}

.input-icon {
  position: absolute;
  left: 14px;
  color: #7a90a8;
  pointer-events: none;
}

.field-input {
  width: 100%;
  border: 1.5px solid rgba(201, 151, 58, 0.2);
  border-radius: var(--radius-sm);
  padding: 16px 52px 16px 48px;
  background: rgba(7, 13, 26, 0.8);
  color: var(--text-primary);
  font-size: 17px;
  letter-spacing: 0.12em;
  transition: border-color 0.3s ease, box-shadow 0.3s ease, background 0.3s ease;
  min-height: 54px;
  box-shadow:
    0 4px 12px rgba(0, 0, 0, 0.2),
    inset 0 1px 2px rgba(0, 0, 0, 0.1);
}

.field-input:focus {
  outline: none;
  border-color: rgba(201, 151, 58, 0.5);
  box-shadow: 0 0 0 3px rgba(201, 151, 58, 0.08), 0 4px 16px rgba(0, 0, 0, 0.25);
  background: rgba(7, 13, 26, 0.9);
}

.field-input::placeholder {
  color: #7a90a8;
  letter-spacing: 0.05em;
}

.input-toggle {
  position: absolute;
  right: 12px;
  background: none;
  border: none;
  color: #7a90a8;
  cursor: pointer;
  padding: 6px;
  border-radius: 8px;
  transition: color 0.2s, background 0.2s;
  display: flex;
  align-items: center;
}
.input-toggle:hover { color: var(--accent-gold-light); background: rgba(201, 151, 58, 0.08); }

.mono { font-family: 'IBM Plex Mono', 'SFMono-Regular', 'Menlo', monospace; }

.primary-btn {
  width: 100%;
  border-radius: var(--radius-sm);
  padding: 14px 20px;
  background: linear-gradient(145deg, var(--accent-gold) 0%, #a07830 50%, #7a5a20 100%);
  color: #fff;
  font-weight: 700;
  font-size: 15px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  box-shadow:
    0 6px 24px rgba(160, 120, 48, 0.45),
    0 3px 10px rgba(160, 120, 48, 0.3),
    inset 0 1px 0 rgba(255, 255, 255, 0.15);
  border: none;
  cursor: pointer;
  min-height: 50px;
  transition: all 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
  font-family: inherit;
}

.primary-btn:hover:not(:disabled) {
  box-shadow: 0 8px 28px rgba(160, 120, 48, 0.5), 0 3px 12px rgba(160, 120, 48, 0.35);
  transform: translateY(-1px);
}

.primary-btn:active:not(:disabled) { transform: translateY(0px); }

.primary-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.primary-btn:focus-visible {
  outline: 2px solid rgba(232, 185, 92, 0.7);
  outline-offset: 2px;
}

.warn-box {
  display: flex;
  align-items: center;
  gap: 8px;
  color: #ffb3b3;
  font-size: 13px;
  margin-top: 10px;
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  background: rgba(212, 80, 80, 0.08);
  border: 1px solid rgba(212, 80, 80, 0.15);
}

.warn-box.error {
  background: rgba(212, 80, 80, 0.06);
}

.demo-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 12px;
  color: #a0b0c0;
  padding: 7px 14px;
  border-radius: 999px;
  background: rgba(201, 151, 58, 0.05);
  border: 1px solid rgba(201, 151, 58, 0.08);
}
.demo-hint strong { color: var(--accent-gold-light); }

/* ── Feature Intro (Newbie Guide) ── */
.feature-intro {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 18px;
  border-radius: var(--radius-lg);
  background: var(--glass-bg);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border: 1px solid var(--glass-border);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.3);
}

.intro-step {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
}

.intro-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}
.intro-icon-gold {
  background: rgba(201, 151, 58, 0.12);
  border: 1px solid rgba(201, 151, 58, 0.2);
  color: var(--accent-gold-light);
}
.intro-icon-teal {
  background: rgba(26, 171, 110, 0.1);
  border: 1px solid rgba(26, 171, 110, 0.18);
  color: var(--accent-teal);
}
.intro-icon-red {
  background: rgba(212, 80, 80, 0.1);
  border: 1px solid rgba(212, 80, 80, 0.18);
  color: var(--accent-red);
}

.intro-step strong { display: block; font-size: 13px; font-weight: 700; color: #e4ecf7; }
.intro-step p { margin: 2px 0 0; font-size: 11px; color: #a0b0c0; }

.intro-arrow { color: #7a90a8; flex-shrink: 0; }

@media (max-width: 860px) {
  .feature-intro { flex-direction: column; gap: 10px; }
  .intro-arrow { transform: rotate(90deg); }
}

/* ── Unlocked Layout ── */
.unlocked-layout { margin-top: 16px; display: grid; gap: 14px; }

.hero-greeting {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 18px;
  border-radius: var(--radius-lg);
  background: var(--glass-bg);
  backdrop-filter: blur(24px);
  -webkit-backdrop-filter: blur(24px);
  border: 1px solid var(--glass-border);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
}

.greeting-icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: linear-gradient(135deg, rgba(26, 171, 110, 0.18), rgba(201, 151, 58, 0.12));
  border: 1px solid rgba(26, 171, 110, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  color: #3dd49e;
  flex-shrink: 0;
  box-shadow: 0 0 16px rgba(26, 171, 110, 0.12);
}

.greeting-title {
  margin: 0 0 4px;
  font-family: 'IBM Plex Sans Condensed', 'DIN Condensed', 'PingFang SC', sans-serif;
  font-size: 1.15rem;
  font-weight: 700;
  color: #e4ecf7;
}

.greeting-sub {
  margin: 0;
  font-size: 12px;
  color: #a0b0c0;
}

/* Summary Grid */
.summary-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }

.summary-card {
  position: relative;
  overflow: hidden;
  border-radius: var(--radius-md);
  background: var(--glass-bg);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1.5px solid var(--glass-border);
  box-shadow:
    0 8px 32px rgba(0, 0, 0, 0.35),
    inset 0 1px 0 rgba(255, 255, 255, 0.04);
  padding: 18px 16px;
  cursor: pointer;
  transition: all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  color: var(--text-primary);
}

.summary-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.4);
}

.card-accent-bar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  border-radius: var(--radius-md) var(--radius-md) 0 0;
}

.summary-card.accent-gold .card-accent-bar { background: linear-gradient(90deg, var(--accent-gold), var(--accent-gold-light)); }
.summary-card.accent-red .card-accent-bar { background: linear-gradient(90deg, var(--accent-red), #e07070); }
.summary-card.accent-teal .card-accent-bar { background: linear-gradient(90deg, var(--accent-teal), #2ec888); }

.card-icon {
  margin-bottom: 10px;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.accent-gold .card-icon { background: rgba(201, 151, 58, 0.12); color: var(--accent-gold); }
.accent-red .card-icon { background: rgba(212, 80, 80, 0.1); color: var(--accent-red); }
.accent-teal .card-icon { background: rgba(26, 171, 110, 0.1); color: var(--accent-teal); }

.summary-card small {
  color: #7a90a8;
  font-size: 10px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.summary-card strong {
  display: block;
  margin-top: 5px;
  font-size: 1.7rem;
  font-weight: 800;
  color: #e4ecf7;
  background: none;
  -webkit-background-clip: text;
  -webkit-text-fill-color: #e4ecf7;
  background-clip: text;
}

.summary-card p {
  margin: 5px 0 0;
  color: #a0b0c0;
  font-size: 11px;
}

.card-arrow {
  position: absolute;
  top: 14px;
  right: 14px;
  color: #7a90a8;
  opacity: 0;
  transform: translateX(-4px);
  transition: opacity 0.2s, transform 0.2s;
}
.summary-card:hover .card-arrow { opacity: 1; transform: translateX(0); }

/* Route Grid */
.route-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 12px; }

.route-card {
  border-radius: var(--radius-md);
  background: var(--glass-bg);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid var(--glass-border);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  padding: 18px 16px;
  text-align: left;
  cursor: pointer;
  font: inherit;
  color: var(--text-primary);
  display: flex;
  flex-direction: column;
  gap: 8px;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
  position: relative;
  overflow: hidden;
}

.route-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--accent-gold), transparent);
  opacity: 0;
  transition: opacity 0.3s ease;
}
.route-card:hover::before { opacity: 1; }

.route-card:hover {
  transform: translateY(-2px);
  box-shadow: 0 12px 36px rgba(0, 0, 0, 0.4);
  border-color: rgba(201, 151, 58, 0.25);
}

.route-icon {
  width: 46px;
  height: 46px;
  border-radius: 13px;
  background: linear-gradient(135deg, rgba(201, 151, 58, 0.15), rgba(201, 151, 58, 0.06));
  border: 1px solid rgba(201, 151, 58, 0.2);
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--accent-gold);
  margin-bottom: 4px;
  transition: transform 0.2s ease;
}
.route-card:hover .route-icon { transform: scale(1.04); }
.route-icon-teal {
  background: linear-gradient(135deg, rgba(26, 171, 110, 0.15), rgba(26, 171, 110, 0.06));
  border-color: rgba(26, 171, 110, 0.2);
  color: var(--accent-teal);
}
.route-icon-red {
  background: linear-gradient(135deg, rgba(212, 80, 80, 0.12), rgba(212, 80, 80, 0.05));
  border-color: rgba(212, 80, 80, 0.2);
  color: var(--accent-red);
}
.route-icon-gold {
  background: linear-gradient(135deg, rgba(201, 151, 58, 0.15), rgba(201, 151, 58, 0.06));
  border-color: rgba(201, 151, 58, 0.2);
  color: var(--accent-gold-light);
}
.route-icon-blue {
  background: linear-gradient(135deg, rgba(100,149,237,0.15), rgba(100,149,237,0.06));
  border-color: rgba(100,149,237,0.2);
  color: #7ea5e8;
}
.route-icon-purple {
  background: linear-gradient(135deg, rgba(155,89,182,0.15), rgba(155,89,182,0.06));
  border-color: rgba(155,89,182,0.2);
  color: #c39bd3;
}

.route-card strong { display: block; font-size: 1rem; font-weight: 700; color: #e4ecf7; }
.route-card span { display: block; color: #a0b0c0; font-size: 12px; line-height: 1.5; }

.route-badge {
  position: absolute;
  top: 12px;
  right: 12px;
  background: rgba(201, 151, 58, 0.1);
  color: var(--accent-gold-light);
  border-radius: 999px;
  padding: 3px 9px;
  font-size: 10px;
  font-weight: 700;
  border: 1px solid rgba(201, 151, 58, 0.18);
}
.route-badge.teal { background: rgba(26, 171, 110, 0.1); color: #3dd49e; border-color: rgba(26, 171, 110, 0.18); }
.route-badge.orange { background: rgba(212, 80, 80, 0.1); color: #e07070; border-color: rgba(212, 80, 80, 0.18); }

/* Groups Card */
.groups-card {
  border-radius: var(--radius-md);
  background: var(--glass-bg);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  border: 1px solid var(--glass-border);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
  padding: 16px;
  color: var(--text-primary);
}

.groups-card header {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
  margin-bottom: 14px;
  padding-bottom: 12px;
  border-bottom: 1px solid rgba(201, 151, 58, 0.08);
}

.group-header-left {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--accent-gold);
  font-weight: 700;
}

.group-count-badge {
  background: rgba(201, 151, 58, 0.08);
  color: var(--accent-gold-light);
  border-radius: 999px;
  padding: 4px 12px;
  font-size: 12px;
  font-weight: 700;
  border: 1px solid rgba(201, 151, 58, 0.12);
}

.group-list {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 8px;
}

.group-row {
  border: 1px solid rgba(201, 151, 58, 0.08);
  border-radius: var(--radius-sm);
  background: rgba(7, 13, 26, 0.4);
  padding: 12px 14px;
  text-align: left;
  cursor: pointer;
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
  font: inherit;
  color: #e4ecf7;
  transition: border-color 0.2s ease, background 0.2s ease, transform 0.15s ease;
}

.group-row:hover {
  border-color: rgba(201, 151, 58, 0.28);
  background: rgba(201, 151, 58, 0.06);
  transform: translateY(-1px);
}

.group-row-left { display: flex; flex-direction: column; gap: 3px; }
.group-row-right { display: flex; align-items: center; gap: 6px; color: #a0b0c0; }

.group-name { font-weight: 700; font-size: 13px; color: #e4ecf7; }
.group-meta { font-size: 11px; color: #a0b0c0; }

.risk-chip {
  background: rgba(212, 80, 80, 0.1);
  color: #e07070;
  border-radius: 999px;
  padding: 2px 7px;
  font-size: 10px;
  font-weight: 700;
}

/* Responsive */
@media (max-width: 980px) {
  .summary-grid, .route-grid, .group-list { grid-template-columns: 1fr; }
}

@media (max-width: 720px) {
  .vault-home { padding: 10px 10px 90px; }
  .topbar { flex-direction: column; padding: 12px 16px; }
  .topbar-actions { width: 100%; justify-content: space-between; }
}
</style>
