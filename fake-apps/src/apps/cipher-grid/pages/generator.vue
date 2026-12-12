<template>
  <section class="generator-page" data-testid="cipher-generator-shell">
    <!-- Header -->
    <header class="generator-topbar">
      <button class="ghost-btn" data-testid="cipher-generator-back" type="button" @click="goHome">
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
        <p class="kicker">Password Generator</p>
        <h1>Generate Strong Password</h1>
      </div>
      <div class="topbar-actions">
        <button class="action-btn" data-testid="cipher-generator-open-new" type="button" @click="openComposeNew">New Password Record</button>
        <button class="action-btn" data-testid="cipher-generator-open-safety" type="button" @click="openSafety">Safety Check</button>
      </div>
    </header>

    <section class="generator-layout">
      <!-- Preview Card -->
      <article class="preview-card">
        <div class="card-header">
          <div class="card-title">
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
            <span>Candidate Password</span>
          </div>
        </div>

        <div class="password-display">
          <span class="password-text mono" data-testid="cipher-generator-preview">{{ store.generator.preview }}</span>
        </div>

        <div class="strength-meter">
          <div class="strength-bar">
            <div class="strength-fill" :class="passwordStrength.class" :style="{ width: passwordStrength.width }" />
          </div>
          <span class="strength-label" :class="passwordStrength.class">{{ passwordStrength.label }}</span>
        </div>

        <div class="length-control">
          <label for="cipher-length-slider">Password Length</label>
          <div class="length-value">{{ store.generator.length }}</div>
          <input
            id="cipher-length-slider"
            data-testid="cipher-length-slider"
            max="64"
            min="8"
            step="1"
            type="range"
            :value="store.generator.length"
            @input="changeLength"
          >
        </div>

        <div class="toggle-pills">
          <button
            class="toggle-pill"
            :class="{ active: store.generator.includeUpper }"
            data-testid="cipher-toggle-upper"
            type="button"
            @click="toggleOption('includeUpper')"
          >
            <span class="pill-icon">A</span>Uppercase
          </button>
          <button
            class="toggle-pill"
            :class="{ active: store.generator.includeLower }"
            data-testid="cipher-toggle-lower"
            type="button"
            @click="toggleOption('includeLower')"
          >
            <span class="pill-icon">a</span>Lowercase
          </button>
          <button
            class="toggle-pill"
            :class="{ active: store.generator.includeNumbers }"
            data-testid="cipher-toggle-numbers"
            type="button"
            @click="toggleOption('includeNumbers')"
          >
            <span class="pill-icon">#</span>Numbers
          </button>
          <button
            class="toggle-pill"
            :class="{ active: store.generator.includeSymbols }"
            data-testid="cipher-toggle-symbols"
            type="button"
            @click="toggleOption('includeSymbols')"
          >
            <span class="pill-icon">!</span>Symbols
          </button>
        </div>

        <div class="card-actions">
          <button
            class="primary-btn large"
            data-testid="cipher-apply-generated"
            :disabled="applying"
            type="button"
            @click="applyToTarget"
          >
            <svg
              v-if="applying"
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
            <svg
              v-else
              fill="none"
              height="16"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="16"
            >
              <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            {{ applying ? 'Applying...' : 'Apply to Target Record' }}
          </button>
        </div>
        <p v-if="statusMessage" class="status-line">{{ statusMessage }}</p>
      </article>

      <!-- Target Card -->
      <article class="target-card">
        <div class="card-header">
          <div class="card-title">
            <svg
              fill="none"
              height="18"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="18"
            >
              <path d="M20 7h-9M14 17H5M17 17a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM7 7a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
            </svg>
            <span>Apply Target</span>
          </div>
        </div>

        <label class="field">
          <span class="field-label">Select Password Record</span>
          <select v-model="targetEntryId" class="field-input" data-testid="cipher-generator-target">
            <option value="">Please select a password record to update</option>
            <option v-for="item in store.decoratedEntries" :key="item.id" :value="item.id">
              {{ item.title }} / {{ item.username || 'No username' }}
            </option>
          </select>
        </label>

        <div class="target-actions">
          <button
            class="action-btn"
            data-testid="cipher-generator-open-entry"
            :disabled="!targetEntryId"
            type="button"
            @click="openTargetEntry"
          >
            <svg
              fill="none"
              height="14"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="14"
            >
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" /><circle cx="12" cy="12" r="3" />
            </svg>
            View
          </button>
          <button class="action-btn" :disabled="!targetEntryId" type="button" @click="openTargetCompose">
            <svg
              fill="none"
              height="14"
              stroke="currentColor"
              stroke-width="2"
              viewBox="0 0 24 24"
              width="14"
            >
              <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
            Edit
          </button>
        </div>

        <div class="divider" />

        <div class="card-title" style="margin-bottom: 12px;">
          <svg
            fill="none"
            height="16"
            stroke="currentColor"
            stroke-width="2"
            viewBox="0 0 24 24"
            width="16"
          >
            <line x1="12" x2="12" y1="5" y2="19" /><line x1="5" x2="19" y1="12" y2="12" />
          </svg>
          <span>New Password Record</span>
        </div>
        <button class="primary-btn large full" type="button" @click="openComposeWithGenerated">
          <svg
            fill="none"
            height="16"
            stroke="currentColor"
            stroke-width="2"
            viewBox="0 0 24 24"
            width="16"
          >
            <path d="M12 2L4 6v6c0 5.25 3.4 10.15 8 11.85 4.6-1.7 8-6.6 8-11.85V6L12 2z" />
          </svg>
          Go to New with Candidates
        </button>
      </article>
    </section>

    <CipherTabBar v-if="store.security.unlocked" active-tab="generator" />
  </section>
</template>

<script setup>
  import CipherTabBar from '@/apps/cipher-grid/components/CipherTabBar.vue'
  import { useCipherGridStore } from '@/apps/cipher-grid/stores/cipherGrid'

  const route = useRoute()
  const router = useRouter()
  const store = useCipherGridStore()

  const targetEntryId = ref('')
  const statusMessage = ref('')
  const refreshing = ref(false)
  const applying = ref(false)

  const passwordStrength = computed(() => {
    const pwd = store.generator.preview || ''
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

  onMounted(async () => {
    await store.bootstrap()
    if (!store.security.unlocked) {
      router.replace('/apps/cipher-grid')
      return
    }
    const fromQuery = String(route.query.entry || '')
    if (fromQuery && store.entries.some(item => item.id === fromQuery)) {
      targetEntryId.value = fromQuery
    }
    if (!store.generator.preview) {
      store.refreshGeneratedPreview('generator-init')
    }
  })

  function changeLength (event) {
    store.setGeneratorOption('length', Number(event?.target?.value || store.generator.length))
  }

  function toggleOption (key) {
    store.setGeneratorOption(key, !store.generator[key])
  }

  function refreshGenerated () {
    refreshing.value = true
    store.refreshGeneratedPreview('generator-center')
    setTimeout(() => {
      refreshing.value = false
    }, 300)
  }

  function applyToTarget () {
    if (!targetEntryId.value) {
      statusMessage.value = 'Please select a target record first.'
      return
    }
    applying.value = true
    const updated = store.applyGeneratedPassword(targetEntryId.value, store.generator.preview)
    if (!updated) {
      applying.value = false
      statusMessage.value = 'Apply failed, target record does not exist.'
      return
    }
    applying.value = false
    statusMessage.value = `Applied to "${updated.title}".`
  }

  function openTargetEntry () {
    if (!targetEntryId.value) return
    router.push(`/apps/cipher-grid/entry/${targetEntryId.value}`)
  }

  function openTargetCompose () {
    if (!targetEntryId.value) return
    router.push(`/apps/cipher-grid/compose/${targetEntryId.value}`)
  }

  function openComposeWithGenerated () {
    router.push('/apps/cipher-grid/compose/new')
  }

  function openComposeNew () {
    router.push('/apps/cipher-grid/compose/new')
  }

  function openSafety () {
    router.push('/apps/cipher-grid/safety')
  }

  function goHome () {
    router.push('/apps/cipher-grid')
  }
</script>

<style scoped>
.generator-page {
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
    radial-gradient(ellipse at 15% 12%, rgba(26, 171, 110, 0.04) 0%, transparent 45%),
    repeating-linear-gradient(0deg, transparent, transparent 48px, rgba(201, 151, 58, 0.012) 48px, rgba(201, 151, 58, 0.012) 49px),
    repeating-linear-gradient(90deg, transparent, transparent 48px, rgba(201, 151, 58, 0.012) 48px, rgba(201, 151, 58, 0.012) 49px),
    linear-gradient(180deg, var(--bg-dark) 0%, var(--bg-mid) 34%, #e2e8ee 34%, #edf1f5 100%);
  font-family: 'IBM Plex Sans', 'Avenir Next', 'PingFang SC', sans-serif;
}

.generator-topbar {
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
.generator-topbar h1 {
  margin: 0;
  font-family: 'IBM Plex Sans Condensed', 'DIN Condensed', 'PingFang SC', sans-serif;
  font-size: 1.1rem;
}
.generator-topbar p { margin: 4px 0 0; color: var(--text-secondary); }

.topbar-actions { display: flex; gap: 8px; flex-wrap: wrap; }

.kicker {
  margin: 0;
  font-size: 10px;
  letter-spacing: 0.25em;
  text-transform: uppercase;
  color: var(--text-muted);
}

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

.generator-layout {
  margin-top: 14px;
  display: grid;
  grid-template-columns: 1.1fr 0.9fr;
  gap: 14px;
}

.preview-card, .target-card {
  border-radius: var(--radius-lg);
  background: rgba(248, 251, 253, 0.97);
  border: 1px solid rgba(14, 23, 32, 0.1);
  box-shadow: 0 8px 24px rgba(10, 18, 28, 0.15);
  padding: 18px 16px;
  color: #162331;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.card-title {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  font-weight: 700;
  color: var(--accent-gold);
}

.refresh-btn {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 1px solid rgba(201, 151, 58, 0.2);
  border-radius: 999px;
  padding: 6px 12px;
  background: rgba(201, 151, 58, 0.05);
  color: var(--accent-gold-light);
  cursor: pointer;
  font: inherit;
  font-size: 11px;
  font-weight: 600;
  transition: all 0.2s ease;
}
.refresh-btn:hover {
  background: rgba(201, 151, 58, 0.1);
  transform: rotate(30deg);
}

.password-display {
  padding: 16px;
  border-radius: var(--radius-sm);
  background: rgba(6, 14, 24, 0.06);
  border: 1px solid rgba(20, 40, 70, 0.1);
  margin-bottom: 14px;
  text-align: center;
}

.password-text {
  word-break: break-all;
  font-size: 17px;
  letter-spacing: 0.06em;
  color: #142230;
}

.strength-meter {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.strength-bar {
  flex: 1;
  height: 8px;
  border-radius: 999px;
  background: rgba(0, 0, 0, 0.07);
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
  font-weight: 800;
  letter-spacing: 0.05em;
  min-width: 44px;
  text-align: right;
}
.strength-label.strength-weak { color: #e05555; }
.strength-label.strength-fair { color: #e09040; }
.strength-label.strength-good { color: var(--accent-gold); }
.strength-label.strength-strong { color: var(--accent-teal); }

@keyframes strength-shimmer {
  0% { background-position: 0% 0%; }
  100% { background-position: 200% 0%; }
}

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
.spin { animation: spin 1s linear infinite; }

.length-control {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  font-size: 13px;
  color: #5c7284;
}
.length-control label { font-weight: 600; white-space: nowrap; }
.length-value {
  min-width: 32px;
  height: 28px;
  border-radius: 8px;
  background: rgba(201, 151, 58, 0.08);
  color: var(--accent-gold);
  font-weight: 800;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgba(201, 151, 58, 0.12);
}
.length-control input[type="range"] {
  flex: 1;
  height: 6px;
  accent-color: var(--accent-gold);
  cursor: pointer;
}

.toggle-pills {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
  margin-bottom: 16px;
}

.toggle-pill {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 4px;
  border: 1px solid rgba(20, 40, 70, 0.1);
  border-radius: var(--radius-sm);
  padding: 10px 8px;
  background: rgba(10, 18, 28, 0.04);
  color: #5c7284;
  cursor: pointer;
  font: inherit;
  font-size: 12px;
  font-weight: 600;
  transition: all 0.2s ease;
}
.toggle-pill:hover {
  border-color: rgba(201, 151, 58, 0.3);
  background: rgba(201, 151, 58, 0.06);
  color: var(--accent-gold);
}
.toggle-pill.active {
  background: rgba(201, 151, 58, 0.1);
  border-color: rgba(201, 151, 58, 0.3);
  color: var(--accent-gold);
  font-weight: 700;
}
.pill-icon { font-size: 16px; font-weight: 800; font-family: 'IBM Plex Sans Condensed', monospace; }

.card-actions { margin-top: 4px; }

.primary-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  border-radius: var(--radius-sm);
  padding: 12px 16px;
  background: linear-gradient(135deg, var(--accent-gold), #a07830);
  color: #fff;
  font-weight: 700;
  font-size: 14px;
  font-family: inherit;
  border: none;
  cursor: pointer;
  box-shadow: 0 4px 16px rgba(160, 120, 48, 0.35);
  transition: all 0.2s ease;
  min-height: 44px;
}
.primary-btn:hover:not(:disabled) {
  box-shadow: 0 6px 24px rgba(160, 120, 48, 0.45);
  transform: translateY(-1px);
}
.primary-btn:disabled { opacity: 0.5; cursor: not-allowed; }
.primary-btn.large { width: 100%; }
.primary-btn.full { width: 100%; }

.field {
  display: grid;
  gap: 6px;
  font-size: 12px;
  margin-bottom: 12px;
}
.field-label { font-weight: 600; color: #5c7284; }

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

.target-actions { display: flex; gap: 8px; flex-wrap: wrap; }

.divider {
  border-top: 1px solid rgba(20, 40, 70, 0.08);
  margin: 14px 0;
}

.status-line {
  margin: 12px 0 0;
  color: #596979;
  font-size: 13px;
}

.mono { font-family: 'IBM Plex Mono', 'SFMono-Regular', 'Menlo', monospace; }

@media (max-width: 1020px) { .generator-layout { grid-template-columns: 1fr; } }
@media (max-width: 860px) { .generator-topbar { flex-direction: column; gap: 8px; } }
@media (max-width: 720px) { .generator-page { padding: 10px 10px 86px; } }
</style>
