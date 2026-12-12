<template>
  <section class="compose-page" data-testid="feng-compose-modal">
    <header class="stage-header">
      <div>
        <p class="stage-eyebrow">Compose</p>
        <h2>{{ composeTitle }}</h2>
        <small>Send directly when done, or minimize to continue later.</small>
      </div>
      <div class="inline-row">
        <button class="ghost" type="button" @click="goMail">Back to Inbox</button>
      </div>
    </header>

    <div class="stage-body">
      <aside class="stage-rail">
        <article class="rail-card">
          <h4>Continue Drafts</h4>
          <button
            v-for="draft in draftPreviewList.slice(0, 5)"
            :key="draft.id"
            class="item-btn"
            type="button"
            @click="openDraft(draft.id)"
          >
            <span>{{ draft.subject || '(No Subject Draft)' }}</span>
            <em>{{ formatDateTime(draft.updatedAt) }}</em>
          </button>
          <p v-if="draftPreviewList.length === 0" class="empty-item">No Drafts Yet</p>
        </article>
        <article class="rail-card">
          <h4>Send Queue</h4>
          <p class="rail-muted">{{ store.queueItems.length }} emails pending</p>
          <button class="ghost" type="button" @click="openQueueOverview">View Send Queue</button>
        </article>
        <article class="rail-card">
          <h4>Draft Staging</h4>
          <ul class="mini-log-list">
            <li v-for="row in draftPreviewList.slice(0, 4)" :key="row.id">
              <strong>{{ row.subject || '(No Subject)' }}</strong>
              <small>{{ row.toText || 'No recipient specified' }}</small>
            </li>
            <li v-if="draftPreviewList.length === 0" class="empty-hint">No Drafts</li>
          </ul>
        </article>
      </aside>

      <article class="compose-card">
        <header class="compose-head">
          <h3>{{ composeTitle }}</h3>
          <div class="inline-row">
            <button class="ghost" type="button" @click="minimizeCompose">Minimize</button>
            <button class="ghost" type="button" @click="closeCompose">Close</button>
          </div>
        </header>

        <form class="compose-form" @submit.prevent="sendCompose">
          <div class="form-grid">
            <label>
              <span class="field-label">From Account <span class="field-hint" title="Select which email account to send from">ℹ️</span></span>
              <select v-model="composeForm.accountId" required>
                <option v-for="item in store.accounts" :key="item.id" :value="item.id">
                  {{ item.displayName || item.email }}
                </option>
              </select>
            </label>
            <label>
              <span class="field-label">To <span class="field-hint" title="Required. Auto-filled when replying. Separate multiple recipients with commas or semicolons.">ℹ️</span></span>
              <input v-model="composeForm.toText" placeholder="Separate multiple recipients with commas" required type="text">
            </label>
            <label>
              <span class="field-label">CC <span class="field-hint" title="Notify recipients; other recipients can see who is CC'd. E.g., supervisors who need to be informed but don't need to reply.">ℹ️</span></span>
              <input v-model="composeForm.ccText" placeholder="Optional" type="text">
            </label>
            <label>
              <span class="field-label">BCC <span class="field-hint" title="Hidden copy; other recipients cannot see the BCC list. Often used for confidential emails or protecting recipient privacy.">ℹ️</span></span>
              <input v-model="composeForm.bccText" placeholder="Optional" type="text">
            </label>
            <label class="span-full">
              <span class="field-label">Subject <span class="field-hint" title="Email subject. Keep it concise and clear so recipients know immediately.">ℹ️</span></span>
              <input v-model="composeForm.subject" placeholder="e.g., Next Week's Meeting Schedule" type="text">
            </label>
            <label>
              <span class="field-label">Content Format <span class="field-hint" title="Plain text: text only; Rich text: supports bold, lists, and simple formatting.">ℹ️</span></span>
              <select v-model="composeForm.bodyMode">
                <option value="plain">Plain Text</option>
                <option value="rich">Rich Text (Simplified)</option>
              </select>
            </label>
            <label>
              <span class="field-label">Schedule Date <span class="field-hint" title="Set send date for scheduled emails. Leave blank to send immediately.">ℹ️</span></span>
              <input v-model="composeForm.scheduleDate" type="date">
            </label>
            <label>
              <span class="field-label">Schedule Time <span class="field-hint" title="Set send time. Must be used together with Schedule Date.">ℹ️</span></span>
              <input v-model="composeForm.scheduleTime" type="time">
            </label>
            <label class="span-full">
              <span class="field-label">Body <span class="field-hint" title="Email body content. Supports bold, lists, quotes and other formatting.">ℹ️</span></span>
              <textarea v-model="composeForm.body" placeholder="Write your message here" rows="8" />
            </label>
          </div>

          <div class="format-row">
            <button class="ghost" type="button" @click="insertSnippet('**bold**')">Insert Bold</button>
            <button class="ghost" type="button" @click="insertSnippet('- list item')">Insert List</button>
            <button class="ghost" type="button" @click="insertSnippet('> quoted content')">Insert Quote</button>
            <button class="ghost" type="button" @click="saveDraftNow">Save Draft</button>
          </div>

          <div class="drop-zone" @dragover.prevent @drop.prevent="handleDropAttachment">
            <p>Drag files here, or use button to select</p>
            <div class="drop-actions">
              <button class="ghost" type="button" @click="pickComposeAttachment">Select Files</button>
              <small>{{ composeForm.attachments.length }} attachments added</small>
            </div>
            <input
              ref="attachInputRef"
              hidden
              multiple
              type="file"
              @change="onAttachmentInputChange"
            >
          </div>

          <ul class="att-list">
            <li v-for="att in composeForm.attachments" :key="att.id">
              <div>
                <strong>{{ att.fileName }}</strong>
                <small>{{ formatFileSize(att.fileSize) }} · {{ att.mimeType }}</small>
              </div>
              <button class="ghost danger" type="button" @click="removeComposeAttachment(att.id)">Remove</button>
            </li>
            <li v-if="composeForm.attachments.length === 0" class="empty-item">No Attachments</li>
          </ul>

          <div class="form-actions">
            <button :disabled="sendingMail" type="submit">
              <span v-if="sendingMail" class="btn-spinner" />{{ sendingMail ? 'Sending...' : 'Send' }}
            </button>
            <button class="ghost" :disabled="savingDraft" type="button" @click="saveDraftNow">
              <span v-if="savingDraft" class="btn-spinner" />{{ savingDraft ? 'Saving...' : 'Save Draft' }}
            </button>
          </div>
        </form>
      </article>
    </div>
  </section>
</template>

<script setup>
  import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useFengjianStore } from '@/apps/fengjian/stores/fengjian'

  const SMART_FOLDERS = {
    QUEUE: '__smart_queue__',
  }

  const store = useFengjianStore()
  const route = useRoute()
  const router = useRouter()

  const composeForm = reactive({
    draftId: '',
    accountId: '',
    toText: '',
    ccText: '',
    bccText: '',
    subject: '',
    body: '',
    bodyMode: 'plain',
    scheduleDate: '',
    scheduleTime: '',
    attachments: [],
  })

  const attachInputRef = ref(null)
  const composeDirty = ref(false)
  const composeSnapshot = ref('')
  const sendingMail = ref(false)
  const savingDraft = ref(false)
  let autosaveTimer = null
  let sendTimer = null

  const composeTitle = computed(() => (composeForm.draftId ? 'Edit Draft' : 'New Email'))
  const draftPreviewList = computed(() => store.drafts
    .slice()
    .sort((a, b) => String(b.updatedAt || '').localeCompare(String(a.updatedAt || '')))
    .slice(0, 8))

  watch(
    () => [
      composeForm.draftId,
      composeForm.accountId,
      composeForm.toText,
      composeForm.ccText,
      composeForm.bccText,
      composeForm.subject,
      composeForm.body,
      composeForm.bodyMode,
      composeForm.scheduleDate,
      composeForm.scheduleTime,
      composeForm.attachments.map(item => `${item.id}|${item.fileName}|${item.fileSize}|${item.mimeType}|${item.localPath}`).join('||'),
    ],
    () => {
      composeDirty.value = createComposeSnapshot() !== composeSnapshot.value
    },
    { flush: 'post' },
  )

  watch(
    () => route.query.draftId,
    value => {
      const draftId = String(value || '').trim()
      if (draftId) {
        loadDraft(draftId)
        return
      }
      if (!composeForm.draftId) {
        startNewCompose()
      }
    },
  )

  onMounted(async () => {
    await store.hydrate()
    const draftId = String(route.query.draftId || '').trim()
    if (draftId) {
      loadDraft(draftId)
    } else {
      startNewCompose()
    }
    startAutosave()
  })

  onBeforeUnmount(() => {
    stopAutosave()
  })

  function startNewCompose () {
    composeForm.draftId = ''
    composeForm.accountId = store.currentAccount?.id || store.accounts[0]?.id || ''
    composeForm.toText = ''
    composeForm.ccText = ''
    composeForm.bccText = ''
    composeForm.subject = ''
    composeForm.body = ''
    composeForm.bodyMode = 'plain'
    composeForm.scheduleDate = ''
    composeForm.scheduleTime = ''
    composeForm.attachments = []
    markComposeClean()
  }

  function loadDraft (draftId = '') {
    const draft = store.drafts.find(item => item.id === draftId)
    if (!draft) {
      startNewCompose()
      return
    }
    composeForm.draftId = draft.id
    composeForm.accountId = draft.accountId || store.currentAccount?.id || store.accounts[0]?.id || ''
    composeForm.toText = (draft.toList || []).join(', ')
    composeForm.ccText = (draft.ccList || []).join(', ')
    composeForm.bccText = (draft.bccList || []).join(', ')
    composeForm.subject = draft.subject || ''
    composeForm.body = draft.body || ''
    composeForm.bodyMode = draft.bodyMode || 'plain'
    const schedule = isoToLocalDateTimeInput(draft.scheduleAt || '')
    composeForm.scheduleDate = schedule.date
    composeForm.scheduleTime = schedule.time
    composeForm.attachments = Array.isArray(draft.attachments) ? draft.attachments.map(item => ({ ...item })) : []
    markComposeClean()
  }

  function goMail () {
    router.push('/apps/fengjian')
  }

  function openQueueOverview () {
    store.setCurrentFolder(SMART_FOLDERS.QUEUE)
    goMail()
  }

  function openDraft (draftId = '') {
    router.replace({
      path: '/apps/fengjian/compose',
      query: { draftId },
    })
  }

  function minimizeCompose () {
    saveDraftNow(true)
    goMail()
  }

  function closeCompose () {
    if (composeDirty.value) {
      saveDraftNow(true)
    }
    goMail()
  }

  function toAddressList (text = '') {
    return String(text || '')
      .split(/[，,;|]/)
      .map(item => String(item || '').trim())
      .filter(Boolean)
  }

  function scheduleLocalToIso (dateText = '', timeText = '') {
    const date = String(dateText || '').trim()
    const time = String(timeText || '').trim()
    if (!date || !time) return ''
    const parsed = new Date(`${date}T${time}`)
    if (Number.isNaN(parsed.getTime())) return ''
    return parsed.toISOString()
  }

  function isoToLocalDateTimeInput (value = '') {
    const text = String(value || '').trim()
    if (!text) return { date: '', time: '' }
    const date = new Date(text)
    if (Number.isNaN(date.getTime())) return { date: '', time: '' }
    const offset = date.getTimezoneOffset()
    const localDate = new Date(date.getTime() - offset * 60_000)
    const iso = localDate.toISOString()
    return {
      date: iso.slice(0, 10),
      time: iso.slice(11, 16),
    }
  }

  function buildComposePayload () {
    return {
      draftId: composeForm.draftId,
      accountId: composeForm.accountId,
      toList: toAddressList(composeForm.toText),
      ccList: toAddressList(composeForm.ccText),
      bccList: toAddressList(composeForm.bccText),
      subject: composeForm.subject,
      body: composeForm.body,
      bodyMode: composeForm.bodyMode,
      scheduleAt: scheduleLocalToIso(composeForm.scheduleDate, composeForm.scheduleTime),
      attachments: composeForm.attachments,
    }
  }

  function saveDraftNow (minimized = false) {
    if (savingDraft.value) return
    savingDraft.value = true
    const payload = buildComposePayload()
    const id = store.saveDraft({
      id: composeForm.draftId,
      accountId: payload.accountId,
      toList: payload.toList,
      ccList: payload.ccList,
      bccList: payload.bccList,
      subject: payload.subject,
      body: payload.body,
      bodyMode: payload.bodyMode,
      attachments: payload.attachments,
      scheduleAt: payload.scheduleAt,
      createdAt: composeForm.draftId ? undefined : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      minimized,
    })
    composeForm.draftId = id
    markComposeClean()
    setTimeout(() => {
      savingDraft.value = false
    }, 400)
  }

  function sendCompose () {
    if (sendTimer || sendingMail.value) return
    sendingMail.value = true
    sendTimer = setTimeout(() => {
      sendTimer = null
    }, 1000)
    const payload = buildComposePayload()
    const result = store.sendFromCompose(payload)
    if (result.ok) {
      sendingMail.value = false
      goMail()
    } else if (result.reason === 'missing_recipient') {
      sendingMail.value = false
      store.statusText = 'Please fill in recipients'
    } else if (result.reason === 'missing_account') {
      sendingMail.value = false
      store.statusText = 'Please select sending account'
    }
  }

  function insertSnippet (text = '') {
    composeForm.body = `${composeForm.body}${composeForm.body ? '\n' : ''}${text}`
    composeDirty.value = true
  }

  function pickComposeAttachment () {
    attachInputRef.value?.click()
  }

  function onAttachmentInputChange (event) {
    const files = Array.from(event?.target?.files || [])
    if (files.length === 0) return
    for (const file of files) {
      composeForm.attachments.push({
        id: `att-compose-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || 'application/octet-stream',
        localPath: `local://uploads/${file.name}`,
      })
    }
    composeDirty.value = true
    event.target.value = ''
  }

  function handleDropAttachment (event) {
    const files = Array.from(event?.dataTransfer?.files || [])
    if (files.length === 0) return
    for (const file of files) {
      composeForm.attachments.push({
        id: `att-drop-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
        fileName: file.name,
        fileSize: file.size,
        mimeType: file.type || 'application/octet-stream',
        localPath: `local://uploads/${file.name}`,
      })
    }
    composeDirty.value = true
  }

  function removeComposeAttachment (id = '') {
    composeForm.attachments = composeForm.attachments.filter(item => item.id !== id)
    composeDirty.value = true
  }

  function createComposeSnapshot () {
    return JSON.stringify({
      draftId: composeForm.draftId || '',
      accountId: composeForm.accountId || '',
      toText: composeForm.toText || '',
      ccText: composeForm.ccText || '',
      bccText: composeForm.bccText || '',
      subject: composeForm.subject || '',
      body: composeForm.body || '',
      bodyMode: composeForm.bodyMode || 'plain',
      scheduleDate: composeForm.scheduleDate || '',
      scheduleTime: composeForm.scheduleTime || '',
      attachments: composeForm.attachments.map(item => ({
        id: item.id || '',
        fileName: item.fileName || '',
        fileSize: Number(item.fileSize || 0),
        mimeType: item.mimeType || '',
        localPath: item.localPath || '',
      })),
    })
  }

  function markComposeClean () {
    composeSnapshot.value = createComposeSnapshot()
    composeDirty.value = false
  }

  function startAutosave () {
    stopAutosave()
    autosaveTimer = setInterval(() => {
      if (!composeDirty.value) return
      saveDraftNow(true)
      store.statusText = 'Draft auto-saved (every 30 seconds)'
    }, 30_000)
  }

  function stopAutosave () {
    if (autosaveTimer) {
      clearInterval(autosaveTimer)
      autosaveTimer = null
    }
  }

  function formatDateTime (value = '') {
    const text = String(value || '')
    if (!text) return '--'
    return text.replace('T', ' ').slice(0, 16)
  }

  function formatFileSize (value = 0) {
    const bytes = Number(value || 0)
    if (bytes < 1024) return `${bytes}B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`
    return `${(bytes / 1024 / 1024).toFixed(2)}MB`
  }

  function renderSecurityAction (action = '') {
    const map = {
      unlock_success: 'Unlock successful',
      unlock_failed: 'Unlock failed',
      app_lock: 'App locked',
      password_reset: 'Password updated',
    }
    return map[action] || 'System status updated'
  }
</script>

<style scoped>
.compose-page {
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
  font-size: 20px;
}

.stage-header small {
  color: var(--muted);
}

.stage-body {
  padding: 10px;
  display: grid;
  grid-template-columns: 280px minmax(0, 1fr);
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
  display: grid;
  gap: 8px;
}

.rail-card h4,
.compose-head h3 {
  margin: 0;
}

.rail-muted {
  margin: 0;
  color: var(--muted);
  font-size: 12px;
}

.item-btn {
  width: 100%;
  min-height: 34px;
  border: 1px solid #e2e8f5;
  background: #fff;
  text-align: left;
  border-radius: 8px;
  display: flex;
  justify-content: space-between;
  gap: 8px;
  padding: 0 10px;
  color: #374760;
  cursor: pointer;
}

.item-btn em {
  font-style: normal;
  color: var(--muted);
  font-size: 12px;
}

.mini-log-list {
  margin: 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 6px;
}

.mini-log-list li {
  border: 1px solid #e2e9f4;
  border-radius: 10px;
  padding: 7px 8px;
  display: grid;
  gap: 2px;
}

.mini-log-list small {
  font-size: 11px;
  color: var(--muted);
}

.compose-card {
  border: 1px solid var(--line);
  border-radius: 14px;
  background: #fff;
  padding: 12px;
}

.compose-head,
.form-actions,
.inline-row {
  display: flex;
  gap: 8px;
  align-items: center;
  justify-content: space-between;
}

.compose-form,
.form-grid,
.drop-zone,
.att-list,
.form-grid label {
  display: grid;
  gap: 8px;
}

.form-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.form-grid .span-full {
  grid-column: span 2;
}

.form-grid label {
  font-size: 12px;
  color: var(--muted);
}

.field-label {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}

.field-hint {
  cursor: help;
  font-size: 12px;
  opacity: 0.6;
  transition: opacity 0.15s;
}

.field-hint:hover {
  opacity: 1;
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

.danger {
  color: #bf3f3f;
  border-color: #f1cdcd;
  background: #fff7f7;
}

.format-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.drop-zone {
  border: 1px dashed #b7c7e3;
  border-radius: 10px;
  background: #f8fbff;
  padding: 10px;
  text-align: center;
}

.drop-zone p,
.empty-item {
  margin: 0;
  color: var(--muted);
}

.drop-actions {
  display: flex;
  justify-content: center;
  gap: 8px;
  flex-wrap: wrap;
  align-items: center;
}

.att-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.att-list li {
  border: 1px solid var(--line);
  border-radius: 12px;
  padding: 8px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 8px;
  align-items: center;
}

.empty-item {
  border: 1px dashed #cfd8e8;
  border-radius: 10px;
  padding: 10px;
  text-align: center;
  font-size: 13px;
}

@media (max-width: 960px) {
  .stage-body {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .stage-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .form-grid {
    grid-template-columns: 1fr;
  }

  .form-grid .span-full,
  .att-list li {
    grid-column: span 1;
    grid-template-columns: 1fr;
  }
}

.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  margin-right: 6px;
  vertical-align: middle;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}

button:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

button:disabled .btn-spinner {
  border-color: rgba(95, 112, 141, 0.3);
  border-top-color: #5f708d;
}
</style>
