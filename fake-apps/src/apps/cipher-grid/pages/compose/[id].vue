<template>
  <section class="compose-page" data-testid="cipher-compose-shell">
    <header class="compose-topbar card dark">
      <button class="ghost-btn" data-testid="cipher-compose-back" type="button" @click="goBack">Back</button>
      <div>
        <p class="kicker">Edit Password Record</p>
        <h1>{{ pageTitle }}</h1>
      </div>
      <div class="topbar-actions">
        <button class="ghost-btn" data-testid="cipher-open-generator-center" type="button" @click="openGeneratorPage">
          Generator
        </button>
        <button class="ghost-btn" data-testid="cipher-open-safety-center" type="button" @click="openSafetyPage">Safety Check</button>
      </div>
    </header>

    <section class="compose-layout">
      <article class="card form-card" data-testid="cipher-edit-form">
        <div class="field-grid">
          <label class="field">
            Title
            <input
              v-model="draft.title"
              class="field-input"
              data-testid="cipher-entry-title-input"
              maxlength="80"
              type="text"
            >
          </label>
          <label class="field">
            Group
            <select v-model="draft.groupId" class="field-input" data-testid="cipher-entry-group-select">
              <option v-for="group in store.visibleGroups" :key="group.id" :value="group.id">{{ group.name }}</option>
            </select>
          </label>
          <label class="field">
            Username
            <input
              v-model="draft.username"
              class="field-input"
              data-testid="cipher-entry-username-input"
              maxlength="120"
              type="text"
            >
          </label>
          <label class="field">
            Password
            <input
              v-model="draft.password"
              class="field-input mono"
              data-testid="cipher-entry-password-input"
              maxlength="160"
              type="text"
            >
          </label>
          <label class="field">
            Storage Slot
            <input v-model="draft.storageSlot" class="field-input" maxlength="120" type="text">
          </label>
          <label class="field">
            2FA Method
            <input v-model="draft.twoFactorMode" class="field-input" maxlength="40" type="text">
          </label>
          <label class="field">
            Security Level
            <input v-model="draft.securityTier" class="field-input" maxlength="40" type="text">
          </label>
          <label class="field">
            Rotation Cycle (days)
            <input
              v-model.number="draft.rotationWindowDays"
              class="field-input"
              max="90"
              min="14"
              type="number"
            >
          </label>
          <label class="field field-full">
            Notes
            <textarea v-model="draft.notes" class="field-input text-area" data-testid="cipher-entry-notes-input" maxlength="400" />
          </label>
          <label class="favorite-row">
            <input v-model="draft.favorite" type="checkbox">
            Add to Quick Access
          </label>
        </div>

        <div class="actions">
          <button
            class="primary-btn"
            data-testid="cipher-save-entry"
            :disabled="saving"
            type="button"
            @click="saveEntry"
          >
            <svg
              v-if="saving"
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
            {{ saving ? 'Saving...' : 'Save Password Record' }}
          </button>
          <button class="ghost-btn" type="button" @click="cancelEdit">Cancel</button>
        </div>
        <p v-if="statusMessage" class="status-line">{{ statusMessage }}</p>
      </article>

      <article class="card generator-card">
        <div class="card-head">
          <div>
            <p class="kicker">Generator</p>
            <h3>Password Candidates</h3>
          </div>
        </div>

        <p class="preview mono" data-testid="cipher-generator-preview">{{ store.generator.preview }}</p>
        <div class="strength-meter">
          <div class="strength-bar">
            <div class="strength-fill" :class="passwordStrength.class" :style="{ width: passwordStrength.width }" />
          </div>
          <span class="strength-label" :class="passwordStrength.class">{{ passwordStrength.label }}</span>
        </div>
        <label class="field" for="cipher-length-slider">
          Length {{ store.generator.length }}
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
        </label>
        <div class="toggle-pills">
          <button
            class="toggle-pill"
            :class="{ active: store.generator.includeUpper }"
            data-testid="cipher-toggle-upper"
            type="button"
            @click="toggleOption('includeUpper')"
          >Uppercase</button>
          <button
            class="toggle-pill"
            :class="{ active: store.generator.includeLower }"
            data-testid="cipher-toggle-lower"
            type="button"
            @click="toggleOption('includeLower')"
          >Lowercase</button>
          <button
            class="toggle-pill"
            :class="{ active: store.generator.includeNumbers }"
            data-testid="cipher-toggle-numbers"
            type="button"
            @click="toggleOption('includeNumbers')"
          >Numbers</button>
          <button
            class="toggle-pill"
            :class="{ active: store.generator.includeSymbols }"
            data-testid="cipher-toggle-symbols"
            type="button"
            @click="toggleOption('includeSymbols')"
          >Symbols</button>
        </div>
        <div class="actions">
          <button class="primary-btn" data-testid="cipher-apply-generated" type="button" @click="applyGenerated">Apply to Draft</button>
        </div>
      </article>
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

  const draft = reactive({
    id: '',
    groupId: '',
    title: '',
    username: '',
    password: '',
    notes: '',
    favorite: false,
    rotationWindowDays: 30,
    storageSlot: '',
    twoFactorMode: 'Authenticator',
    securityTier: 'High Strength',
  })
  const statusMessage = ref('')
  const saving = ref(false)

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

  const isNewEntry = computed(() => String(route.params.id || '') === 'new')
  const pageTitle = computed(() => isNewEntry.value ? 'New Password Record' : 'Edit Password Record')

  onMounted(async () => {
    await store.bootstrap()
    if (!store.security.unlocked) {
      router.replace('/apps/cipher-grid')
      return
    }
    hydrateFromRoute()
  })

  watch(() => route.params.id, hydrateFromRoute)

  function hydrateFromRoute () {
    const id = String(route.params.id || '')
    statusMessage.value = ''

    if (id === 'new') {
      draft.id = ''
      draft.groupId = store.selectedGroupId || store.groups[0]?.id || ''
      draft.title = ''
      draft.username = ''
      draft.password = store.generator.preview || store.refreshGeneratedPreview('compose-new')
      draft.notes = ''
      draft.favorite = false
      draft.rotationWindowDays = 30
      draft.storageSlot = `${store.sessionMeta.vaultLocation || 'Secure Folder'} / N-${store.totalEntryCount + 1}`
      draft.twoFactorMode = 'Authenticator'
      draft.securityTier = 'High Strength'
      return
    }

    const opened = store.openEntry(id)
    const entry = opened || store.entries.find(item => item.id === id)
    if (!entry) {
      router.replace('/apps/cipher-grid')
      return
    }

    draft.id = entry.id
    draft.groupId = entry.groupId
    draft.title = entry.title
    draft.username = entry.username
    draft.password = entry.password
    draft.notes = entry.notes
    draft.favorite = entry.favorite
    draft.rotationWindowDays = entry.rotationWindowDays
    draft.storageSlot = entry.storageSlot
    draft.twoFactorMode = entry.twoFactorMode
    draft.securityTier = entry.securityTier
  }

  function goBack () {
    if (isNewEntry.value) {
      router.push('/apps/cipher-grid')
      return
    }
    router.push(`/apps/cipher-grid/entry/${draft.id}`)
  }

  function cancelEdit () {
    goBack()
  }

  async function saveEntry () {
    saving.value = true
    const saved = store.upsertEntry({
      id: draft.id,
      groupId: draft.groupId,
      title: draft.title || 'Unnamed Password Record',
      username: draft.username,
      password: draft.password,
      notes: draft.notes,
      favorite: draft.favorite,
      rotationWindowDays: draft.rotationWindowDays,
      storageSlot: draft.storageSlot,
      twoFactorMode: draft.twoFactorMode,
      securityTier: draft.securityTier,
    })
    saving.value = false
    if (!saved) {
      statusMessage.value = 'Save failed, please check if the group exists.'
      return
    }
    statusMessage.value = 'Saved successfully.'
    router.replace(`/apps/cipher-grid/entry/${saved.id}`)
  }

  function changeLength (event) {
    store.setGeneratorOption('length', Number(event?.target?.value || store.generator.length))
  }

  function toggleOption (key) {
    store.setGeneratorOption(key, !store.generator[key])
  }

  function refreshGenerated () {
    store.refreshGeneratedPreview('compose')
  }

  function applyGenerated () {
    const generated = store.generator.preview || store.refreshGeneratedPreview('compose-apply')
    draft.password = store.applyGeneratedToDraft(generated)
    statusMessage.value = 'Written to draft password.'
  }

  function openGeneratorPage () {
    const query = draft.id ? `?entry=${draft.id}` : ''
    router.push(`/apps/cipher-grid/generator${query}`)
  }

  function openSafetyPage () {
    router.push('/apps/cipher-grid/safety')
  }
</script>

<style scoped>
.compose-page {
  --bg-dark: #070d1a;
  --bg-mid: #0c1526;
  --accent-gold: #c9973a;
  --accent-gold-light: #e8b95c;
  --accent-teal: #1aab6e;
  --accent-red: #d45050;
  --text-primary: #e4ecf7;
  --text-secondary: #7a90a8;
  --text-muted: #3f5470;
  min-height: calc(100vh - 24px);
  padding: 16px 16px 100px;
  color: #172434;
  background:
    radial-gradient(ellipse at 15% 5%, rgba(40, 70, 120, 0.3) 0%, transparent 50%),
    radial-gradient(ellipse at 85% 12%, rgba(20, 50, 90, 0.2) 0%, transparent 45%),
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

.compose-topbar {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
}

.compose-topbar.dark {
  background: rgba(6, 12, 22, 0.92);
  backdrop-filter: blur(20px);
  -webkit-backdrop-filter: blur(20px);
  color: #e7eef4;
  border-color: rgba(20, 40, 70, 0.2);
}

.compose-topbar h1,
.card h3 {
  margin: 0;
  font-family: 'IBM Plex Sans Condensed', 'DIN Condensed', 'PingFang SC', sans-serif;
}

.compose-topbar p {
  margin: 6px 0 0;
  color: #c8d4de;
}

.kicker {
  margin: 0 0 6px;
  font-size: 11px;
  letter-spacing: 0.2em;
  text-transform: uppercase;
  color: #8397a7;
}

.topbar-actions,
.actions,
.toggle-pills {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.compose-layout {
  margin-top: 14px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) 320px;
  gap: 14px;
  align-items: start;
}

.field-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.field {
  display: grid;
  gap: 8px;
  font-size: 13px;
}

.field-full {
  grid-column: span 2;
}

.field-input {
  width: 100%;
  border: 1px solid rgba(20, 40, 70, 0.15);
  border-radius: 12px;
  padding: 10px 12px;
  background: rgba(255, 255, 255, 0.95);
  color: #142230;
  font-size: 14px;
  transition: border-color 0.2s ease, box-shadow 0.2s ease;
}

.field-input:focus {
  outline: none;
  border-color: rgba(61, 125, 232, 0.45);
  box-shadow: 0 0 0 3px rgba(61, 125, 232, 0.08), 0 4px 12px rgba(10, 18, 28, 0.06);
}

.text-area {
  min-height: 110px;
  resize: vertical;
}

.favorite-row {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
}

.mono,
.preview {
  font-family: 'IBM Plex Mono', 'SFMono-Regular', 'Menlo', monospace;
}

.status-line {
  margin: 10px 0 0;
  color: #596979;
}

.card-head {
  display: flex;
  justify-content: space-between;
}

.preview {
  padding: 14px 16px;
  border-radius: 14px;
  background: rgba(10, 18, 28, 0.05);
  margin: 12px 0;
  word-break: break-all;
  font-size: 15px;
  border: 1px solid rgba(20, 40, 70, 0.08);
}

.strength-meter {
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 8px 0 14px;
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

@keyframes spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
.spin { animation: spin 1s linear infinite; }

.toggle-pill,
.ghost-btn,
.primary-btn {
  border: none;
  cursor: pointer;
  font: inherit;
  min-height: 44px;
  min-width: 44px;
  transition: box-shadow 0.2s ease, transform 0.15s ease, background 0.2s ease;
}

.toggle-pill,
.ghost-btn {
  border-radius: 999px;
  padding: 9px 14px;
  background: rgba(12, 22, 31, 0.08);
  color: inherit;
}

.toggle-pill.active {
  background: rgba(201, 151, 58, 0.12);
  color: var(--accent-gold);
  font-weight: 600;
}

.toggle-pill:hover {
  background: rgba(201, 151, 58, 0.08);
}

.toggle-pill:focus-visible,
.ghost-btn:focus-visible,
.primary-btn:focus-visible {
  outline: 2px solid rgba(91, 150, 232, 0.6);
  outline-offset: 2px;
}

.ghost-btn:hover {
  background: rgba(12, 22, 31, 0.14);
  box-shadow: 0 2px 10px rgba(10, 18, 28, 0.14);
  transform: translateY(-1px);
}

.primary-btn {
  border-radius: 14px;
  padding: 10px 16px;
  background: linear-gradient(135deg, var(--accent-gold), #a07830);
  color: #fff;
  font-weight: 700;
  box-shadow: 0 4px 20px rgba(160, 120, 48, 0.35);
}

.primary-btn:hover:not(:disabled) {
  box-shadow: 0 6px 24px rgba(160, 120, 48, 0.45);
  transform: translateY(-1px);
}

.primary-btn:disabled { opacity: 0.6; cursor: not-allowed; }

@media (max-width: 1100px) {
  .compose-layout {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 860px) {
  .compose-topbar,
  .field-grid {
    grid-template-columns: 1fr;
  }

  .field-full {
    grid-column: auto;
  }
}

@media (max-width: 720px) {
  .compose-page {
    padding: 10px 10px 86px;
  }
}
</style>
