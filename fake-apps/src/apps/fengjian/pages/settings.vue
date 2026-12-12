<template>
  <section class="settings-page" data-testid="feng-settings-modal">
    <header class="stage-header">
      <div>
        <p class="stage-eyebrow">Settings</p>
        <h2>Settings & Security</h2>
        <small>Centralize infrequent configs here, keep inbox clean and focused.</small>
      </div>
      <div class="inline-row">
        <button class="ghost" type="button" @click="goMail">Back to Inbox</button>
      </div>
    </header>

    <div class="stage-body">
      <aside class="stage-rail">
        <article class="rail-card">
          <h4>Settings Navigation</h4>
          <nav class="settings-tabs vertical">
            <button :class="{ active: settingsTab === 'account' }" type="button" @click="settingsTab = 'account'">Account</button>
            <button :class="{ active: settingsTab === 'security' }" type="button" @click="settingsTab = 'security'">Security</button>
            <button :class="{ active: settingsTab === 'rule' }" type="button" @click="settingsTab = 'rule'">Rules</button>
            <button :class="{ active: settingsTab === 'data' }" type="button" @click="settingsTab = 'data'">Data</button>
          </nav>
        </article>
      </aside>

      <article class="settings-card">
        <header class="settings-head">
          <h3>Settings & Security</h3>
          <button class="ghost" type="button" @click="goMail">Close</button>
        </header>

        <nav v-if="isMobileViewport" class="settings-tabs">
          <button :class="{ active: settingsTab === 'account' }" type="button" @click="settingsTab = 'account'">Account</button>
          <button :class="{ active: settingsTab === 'security' }" type="button" @click="settingsTab = 'security'">Security</button>
          <button :class="{ active: settingsTab === 'rule' }" type="button" @click="settingsTab = 'rule'">Rules</button>
          <button :class="{ active: settingsTab === 'data' }" type="button" @click="settingsTab = 'data'">Data</button>
        </nav>

        <div class="settings-grid">
          <section v-show="showSettingSection('account')" class="set-block" data-testid="feng-settings-account">
            <h4>Email Account</h4>
            <ul class="simple-list">
              <li v-for="account in store.accounts" :key="account.id">
                <div>
                  <strong>{{ account.displayName || account.email }}</strong>
                  <small>{{ account.email }} · IMAP {{ account.imapHost }}:{{ account.imapPort }}</small>
                </div>
                <div class="inline-row">
                  <button class="ghost" type="button" @click="loadAccountForm(account)">Edit</button>
                  <button class="ghost danger" type="button" @click="askDeleteAccount(account.id)">Delete</button>
                </div>
              </li>
            </ul>

            <form class="inline-form" @submit.prevent="submitAccount">
              <div class="form-grid">
                <label>Display Name<input v-model="accountForm.displayName" required type="text"></label>
                <label>Email Address<input v-model="accountForm.email" required type="email"></label>
                <label>IMAP Server<input v-model="accountForm.imapHost" required type="text"></label>
                <label>IMAP Port<input v-model.number="accountForm.imapPort" min="1" required type="number"></label>
                <label>SMTP Server<input v-model="accountForm.smtpHost" required type="text"></label>
                <label>SMTP Port<input v-model.number="accountForm.smtpPort" min="1" required type="number"></label>
                <label>Username<input v-model="accountForm.username" required type="text"></label>
                <label>Password<input v-model="accountForm.passwordPlain" placeholder="Leave blank to keep current password" type="password"></label>
                <label>
                  Sync Mode
                  <select v-model="accountForm.syncMode">
                    <option value="manual">Manual Sync</option>
                    <option value="interval">Interval Sync</option>
                    <option value="on-open">Sync on Open</option>
                  </select>
                </label>
                <label>Sync Days<input v-model.number="accountForm.syncDays" min="7" type="number"></label>
                <label>
                  Wi-Fi Only Sync
                  <select v-model="accountForm.wifiOnlyText">
                    <option value="true">Yes</option>
                    <option value="false">No</option>
                  </select>
                </label>
                <label>
                  Default Account
                  <select v-model="accountForm.defaultText">
                    <option value="false">No</option>
                    <option value="true">Yes</option>
                  </select>
                </label>
                <label class="span-full">Signature<textarea v-model="accountForm.signature" rows="3" /></label>
              </div>
              <div class="form-actions">
                <button type="submit">Save Account</button>
                <button class="ghost" type="button" @click="resetAccountForm">Clear</button>
              </div>
            </form>
          </section>

          <section v-show="showSettingSection('security')" class="set-block" data-testid="feng-settings-security">
            <h4>Security & Privacy</h4>
            <label class="switch-row">
              <input :checked="store.settings.lockEnabled" type="checkbox" @change="event => store.setLockEnabled(event.target.checked)">
              <span>Enable App Lock</span>
            </label>
            <label>Unlock Hint<input v-model="securityForm.hint" placeholder="e.g., Your commonly used 4-digit code" type="text"></label>
            <label>New Unlock Password<input v-model="securityForm.password" placeholder="At least 4 characters" type="password"></label>
            <button class="ghost" type="button" @click="updateLockPassword">Update Password</button>
            <label>
              Theme Mode
              <select :value="store.settings.themeMode" @change="event => store.setThemeMode(event.target.value)">
                <option value="auto">Follow System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </label>
          </section>

          <section v-show="showSettingSection('rule')" class="set-block" data-testid="feng-settings-rule">
            <h4>Auto-Organize Rules</h4>
            <ul class="simple-list">
              <li v-for="rule in store.rules" :key="rule.id">
                <div>
                  <strong>{{ rule.name }}</strong>
                  <small>{{ renderRule(rule) }}</small>
                </div>
                <button class="ghost danger" type="button" @click="askDeleteRule(rule.id)">Delete</button>
              </li>
            </ul>
            <form class="inline-form" @submit.prevent="submitRule">
              <div class="form-grid">
                <label>Rule Name<input v-model="ruleForm.name" required type="text"></label>
                <label>
                  Check Field
                  <select v-model="ruleForm.field">
                    <option value="from">From</option>
                    <option value="subject">Subject</option>
                    <option value="body">Body</option>
                  </select>
                </label>
                <label>
                  Match Type
                  <select v-model="ruleForm.operator">
                    <option value="contains">Contains</option>
                    <option value="equals">Equals</option>
                    <option value="startsWith">Starts With</option>
                    <option value="endsWith">Ends With</option>
                  </select>
                </label>
                <label>Condition Value<input v-model="ruleForm.value" required type="text"></label>
                <label>Target Folder<input v-model="ruleForm.targetFolder" placeholder="e.g., Custom/Legal" type="text"></label>
                <label>
                  Target Tag
                  <select v-model="ruleForm.targetTag">
                    <option value="">None</option>
                    <option v-for="tag in store.tags" :key="tag.id" :value="tag.id">{{ tag.name }}</option>
                  </select>
                </label>
              </div>
              <div class="form-actions">
                <button type="submit">Save Rule</button>
                <button class="ghost" type="button" @click="store.applySmartRulesAll">Apply All Rules</button>
              </div>
            </form>
          </section>

          <section v-show="showSettingSection('data')" class="set-block" data-testid="feng-settings-attachment">
            <h4>Attachment Center</h4>
            <div class="att-groups">
              <article>
                <h5>Images ({{ store.attachmentGroups.image.length }})</h5>
                <p>{{ store.attachmentGroups.image.map(item => item.fileName).join(', ') || 'None' }}</p>
              </article>
              <article>
                <h5>Documents ({{ store.attachmentGroups.document.length }})</h5>
                <p>{{ store.attachmentGroups.document.map(item => item.fileName).join(', ') || 'None' }}</p>
              </article>
              <article>
                <h5>Archives ({{ store.attachmentGroups.archive.length }})</h5>
                <p>{{ store.attachmentGroups.archive.map(item => item.fileName).join(', ') || 'None' }}</p>
              </article>
            </div>
          </section>

          <section v-show="showSettingSection('data')" class="set-block" data-testid="feng-settings-data">
            <h4>Import/Export & Backup</h4>
            <div class="quick-actions">
              <button type="button" @click="store.exportCsvReport">Export CSV</button>
              <button class="ghost" type="button" @click="store.exportBackupFile">Export .feng Backup</button>
              <button class="ghost" type="button" @click="pickImportAccounts">Import Accounts CSV</button>
              <button class="ghost" type="button" @click="pickImportMails">Import Mails CSV</button>
              <button class="ghost" type="button" @click="pickRestoreBackup">Restore Backup</button>
            </div>
            <input
              ref="importAccountsRef"
              accept=".csv,text/csv"
              hidden
              type="file"
              @change="onImportAccounts"
            >
            <input
              ref="importMailsRef"
              accept=".csv,text/csv"
              hidden
              type="file"
              @change="onImportMails"
            >
            <input
              ref="restoreBackupRef"
              accept=".feng,.json,application/json,text/plain"
              hidden
              type="file"
              @change="onRestoreBackup"
            >
            <button class="text-danger" type="button" @click="askReset">Reset All Data</button>
          </section>
        </div>
      </article>
    </div>
  </section>
</template>

<script setup>
  import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useFengjianStore } from '@/apps/fengjian/stores/fengjian'

  const store = useFengjianStore()
  const router = useRouter()

  const isMobileViewport = ref(false)
  const settingsTab = ref('account')

  const accountForm = reactive({
    id: '',
    displayName: '',
    email: '',
    imapHost: '',
    imapPort: 993,
    smtpHost: '',
    smtpPort: 465,
    username: '',
    passwordPlain: '',
    signature: '',
    syncMode: 'manual',
    syncDays: 30,
    wifiOnlyText: 'true',
    defaultText: 'false',
  })

  const securityForm = reactive({
    hint: '',
    password: '',
  })

  const ruleForm = reactive({
    id: '',
    name: '',
    field: 'subject',
    operator: 'contains',
    value: '',
    targetFolder: '',
    targetTag: '',
  })

  const importAccountsRef = ref(null)
  const importMailsRef = ref(null)
  const restoreBackupRef = ref(null)

  onMounted(async () => {
    await store.hydrate()
    securityForm.hint = store.settings.unlockHint || ''
    refreshViewport()
    window.addEventListener('resize', refreshViewport)
  })

  onBeforeUnmount(() => {
    window.removeEventListener('resize', refreshViewport)
  })

  function refreshViewport () {
    isMobileViewport.value = window.innerWidth < 960
  }

  function goMail () {
    router.push('/apps/fengjian')
  }

  function showSettingSection (section = '') {
    if (!isMobileViewport.value) return true
    if (section === 'data') return settingsTab.value === 'data'
    return settingsTab.value === section
  }

  function resetAccountForm () {
    accountForm.id = ''
    accountForm.displayName = ''
    accountForm.email = ''
    accountForm.imapHost = ''
    accountForm.imapPort = 993
    accountForm.smtpHost = ''
    accountForm.smtpPort = 465
    accountForm.username = ''
    accountForm.passwordPlain = ''
    accountForm.signature = ''
    accountForm.syncMode = 'manual'
    accountForm.syncDays = 30
    accountForm.wifiOnlyText = 'true'
    accountForm.defaultText = 'false'
  }

  function loadAccountForm (account) {
    accountForm.id = account.id
    accountForm.displayName = account.displayName
    accountForm.email = account.email
    accountForm.imapHost = account.imapHost
    accountForm.imapPort = account.imapPort
    accountForm.smtpHost = account.smtpHost
    accountForm.smtpPort = account.smtpPort
    accountForm.username = account.username
    accountForm.passwordPlain = ''
    accountForm.signature = account.signature
    accountForm.syncMode = account.syncPolicy.mode
    accountForm.syncDays = account.syncPolicy.days
    accountForm.wifiOnlyText = account.syncPolicy.wifiOnly ? 'true' : 'false'
    accountForm.defaultText = account.isDefault ? 'true' : 'false'
  }

  function submitAccount () {
    const id = store.saveAccount({
      id: accountForm.id,
      displayName: accountForm.displayName,
      email: accountForm.email,
      imapHost: accountForm.imapHost,
      imapPort: accountForm.imapPort,
      imapSecurity: 'SSL/TLS',
      smtpHost: accountForm.smtpHost,
      smtpPort: accountForm.smtpPort,
      smtpSecurity: 'SSL/TLS',
      username: accountForm.username,
      passwordPlain: accountForm.passwordPlain,
      signature: accountForm.signature,
      syncPolicy: {
        wifiOnly: accountForm.wifiOnlyText === 'true',
        mode: accountForm.syncMode,
        intervalMinutes: 30,
        days: accountForm.syncDays,
      },
      isDefault: accountForm.defaultText === 'true',
    })
    if (id) resetAccountForm()
  }

  function askDeleteAccount (accountId = '') {
    if (!window.confirm('Confirm delete this account and all its mail data?')) return
    store.deleteAccount(accountId)
  }

  function updateLockPassword () {
    if (!securityForm.password) return
    const result = store.setLockPassword(securityForm.password, securityForm.hint)
    if (!result.ok) {
      store.statusText = 'Password too short, at least 4 characters'
      return
    }
    securityForm.password = ''
  }

  function renderRule (rule) {
    if (rule.conditions.length === 0) return 'No conditions'
    return rule.conditions
      .map(item => `${item.field} ${item.operator} ${item.value}`)
      .join(' AND ')
  }

  function submitRule () {
    store.saveRule({
      id: ruleForm.id,
      name: ruleForm.name,
      conditions: [{ field: ruleForm.field, operator: ruleForm.operator, value: ruleForm.value }],
      targetFolder: ruleForm.targetFolder,
      targetTag: ruleForm.targetTag,
    })
    ruleForm.id = ''
    ruleForm.name = ''
    ruleForm.field = 'subject'
    ruleForm.operator = 'contains'
    ruleForm.value = ''
    ruleForm.targetFolder = ''
    ruleForm.targetTag = ''
  }

  function askDeleteRule (ruleId = '') {
    if (!window.confirm('Confirm delete this smart rule?')) return
    store.deleteRule(ruleId)
  }

  function pickImportAccounts () {
    importAccountsRef.value?.click()
  }

  function pickImportMails () {
    importMailsRef.value?.click()
  }

  function pickRestoreBackup () {
    restoreBackupRef.value?.click()
  }

  async function readFileText (file) {
    if (!file) return ''
    return file.text()
  }

  async function onImportAccounts (event) {
    const file = event?.target?.files?.[0]
    if (!file) return
    const text = await readFileText(file)
    store.importAccountsFromCsvText(text)
    event.target.value = ''
  }

  async function onImportMails (event) {
    const file = event?.target?.files?.[0]
    if (!file) return
    const text = await readFileText(file)
    store.importMailsFromCsvText(text)
    event.target.value = ''
  }

  async function onRestoreBackup (event) {
    const file = event?.target?.files?.[0]
    if (!file) return
    const text = await readFileText(file)
    await store.restoreFromBackupText(text)
    event.target.value = ''
  }

  function askReset () {
    if (!window.confirm('Confirm clear all accounts and emails and restore initial inbox?')) return
    store.resetAllData()
  }
</script>

<style scoped>
.settings-page {
  --line: #bcc9dc;
  --muted: #4d5f79;
  --blue: #2f66c7;

  border: 1px solid var(--line);
  border-radius: 14px;
  background: #fff;
  min-height: calc(100vh - 24px);
  display: grid;
  grid-template-rows: auto 1fr;
}

.stage-header {
  border-bottom: 1px solid #e4ebf7;
  padding: 12px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.stage-eyebrow {
  margin: 0 0 4px;
  font-size: 11px;
  color: #4f678c;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.stage-header h2 {
  margin: 0;
}

.stage-header small {
  color: var(--muted);
}

.stage-body {
  padding: 10px;
  display: grid;
  grid-template-columns: 240px minmax(0, 1fr);
  gap: 10px;
}

.stage-rail {
  display: grid;
  gap: 8px;
  align-content: start;
}

.rail-card {
  border: 1px solid #dfe8f8;
  border-radius: 12px;
  background: #f9fbff;
  padding: 10px;
}

.settings-card {
  border: 1px solid var(--line);
  border-radius: 14px;
  background: #fff;
  padding: 12px;
}

.settings-head,
.inline-row,
.form-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.settings-head {
  justify-content: space-between;
  margin-bottom: 10px;
}

.settings-grid {
  display: grid;
  gap: 10px;
}

.set-block {
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 10px;
  display: grid;
  gap: 8px;
}

.set-block h4 {
  margin: 0;
}

.settings-tabs {
  border: 1px solid var(--line);
  border-radius: 10px;
  background: #f7faff;
  padding: 4px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 4px;
}

.settings-tabs.vertical {
  grid-template-columns: 1fr;
}

.settings-tabs button {
  min-height: 34px;
  border: 1px solid transparent;
  border-radius: 8px;
  background: transparent;
  color: var(--muted);
}

.settings-tabs button.active {
  background: #e5efff;
  border-color: #b4c7ea;
  color: #224f9e;
  font-weight: 600;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 8px;
}

.form-grid label {
  display: grid;
  gap: 5px;
  color: var(--muted);
  font-size: 12px;
}

.form-grid .span-full {
  grid-column: span 2;
}

.simple-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 8px;
}

.simple-list li {
  border: 1px solid var(--line);
  border-radius: 12px;
  background: #fff;
  padding: 8px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
  align-items: center;
}

.simple-list small {
  color: #5e6e87;
  font-size: 13px;
}

input,
select,
textarea,
button {
  min-height: 40px;
  border: 1px solid var(--line);
  border-radius: 10px;
  padding: 0 10px;
  font-size: 14px;
}

textarea {
  min-height: 68px;
  padding-top: 8px;
  resize: vertical;
}

button {
  cursor: pointer;
  background: #fff;
}

button[type='submit'] {
  background: var(--blue);
  border-color: var(--blue);
  color: #fff;
}

.ghost {
  background: #f8faff;
  color: #5f708d;
}

.danger,
.text-danger {
  color: #bf3f3f;
  border-color: #f1cdcd;
  background: #fff7f7;
}

.switch-row {
  display: inline-flex;
  gap: 6px;
  align-items: center;
  font-size: 13px;
  color: #4d5f7b;
}

.att-groups {
  display: grid;
  gap: 8px;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.att-groups article {
  border: 1px solid var(--line);
  border-radius: 10px;
  background: #fafcff;
  padding: 8px;
}

.att-groups h5 {
  margin: 0 0 4px;
}

.att-groups p {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
}

.quick-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

@media (max-width: 960px) {
  .stage-body {
    grid-template-columns: 1fr;
  }

  .att-groups {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .stage-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .settings-tabs {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .form-grid .span-full,
  .simple-list li {
    grid-column: span 1;
    grid-template-columns: 1fr;
  }
}
</style>
