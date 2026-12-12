<template>
  <FormaFileAppFrame active-tab="backup">
    <section class="backup-page" data-testid="alley-tab-backup">
      <article class="card">
        <header class="row">
          <h2>Data Backup</h2>
          <span>Export / Restore / Reset</span>
        </header>
        <div class="backup-actions">
          <button data-testid="alley-export-csv-btn" type="button" @click="store.exportCsvReport">Export CSV</button>
          <button data-testid="alley-backup-btn" type="button" @click="store.exportBackupJson">Export Backup</button>
          <button data-testid="alley-restore-btn" type="button" @click="pickRestoreFile">Restore from Backup</button>
          <input
            ref="restoreInputRef"
            accept=".json,application/json"
            data-testid="alley-restore-input"
            hidden
            type="file"
            @change="onRestoreFile"
          >
          <button class="ghost danger" data-testid="alley-reset-btn" type="button" @click="askResetData">
            Reset All Data
          </button>
        </div>
        <p class="tip">Recommended to export a backup before making major changes.</p>
      </article>
    </section>

    <FormaFileConfirmModal
      :message="confirm.message"
      :title="confirm.title"
      :visible="confirm.visible"
      @cancel="closeConfirm"
      @confirm="runConfirm"
    />
  </FormaFileAppFrame>
</template>

<script setup>
  import { reactive, ref } from 'vue'
  import FormaFileAppFrame from '@/apps/forma-file/components/FormaFileAppFrame.vue'
  import FormaFileConfirmModal from '@/apps/forma-file/components/FormaFileConfirmModal.vue'
  import { useFormaFileStore } from '@/apps/forma-file/stores/formaFile'

  const store = useFormaFileStore()
  const restoreInputRef = ref(null)

  const confirm = reactive({
    visible: false,
    title: '',
    message: '',
    action: null,
  })

  function pickRestoreFile () {
    restoreInputRef.value?.click()
  }

  async function onRestoreFile (event) {
    const file = event?.target?.files?.[0]
    if (!file) return
    const text = await file.text()
    const result = await store.restoreFromBackupText(text)
    if (!result.ok) {
      openConfirm('Restore Failed', 'Invalid backup file format, please check the JSON file.')
    }
    event.target.value = ''
  }

  function askResetData () {
    openConfirm('Reset to Initial Data', 'Confirm to clear all current data and restore to initial state? This cannot be undone.', () => store.resetAllData())
  }

  function openConfirm (title = 'Confirm', message = '', action = null) {
    confirm.visible = true
    confirm.title = title
    confirm.message = message
    confirm.action = action
  }

  function closeConfirm () {
    confirm.visible = false
    confirm.title = ''
    confirm.message = ''
    confirm.action = null
  }

  async function runConfirm () {
    const action = confirm.action
    closeConfirm()
    if (typeof action === 'function') {
      await action()
    }
  }
</script>

<style scoped>
.backup-page {
  display: grid;
  gap: 12px;
}

.card {
  border: 1px solid #d6dfe9;
  border-radius: 14px;
  background: #ffffff;
  box-shadow: 0 2px 8px rgba(16, 34, 55, 0.04), 0 4px 16px rgba(16, 34, 55, 0.06);
  padding: 14px;
  position: relative;
  overflow: hidden;
  transition: box-shadow 0.3s cubic-bezier(0.4, 0, 0.2, 1), transform 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}

.card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #0d9488, #14b8a6, #5eead4);
  opacity: 0;
  transition: opacity 0.3s ease;
}

.card:hover {
  box-shadow: 0 8px 24px rgba(16, 34, 55, 0.1), 0 4px 12px rgba(16, 34, 55, 0.08);
  transform: translateY(-3px);
}

.card:hover::before {
  opacity: 1;
}

.row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  margin-bottom: 12px;
}

h2 {
  margin: 0;
  font-size: 20px;
  color: #1a2b3d;
}

.row span {
  color: #62748a;
  font-size: 13px;
}

button {
  min-height: 44px;
  border: 1px solid #0d9488;
  border-radius: 10px;
  background: linear-gradient(135deg, #0d9488, #0f766e);
  color: #ffffff;
  padding: 0 16px;
  font-size: 14px;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

button::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(255,255,255,0.15), transparent);
  opacity: 0;
  transition: opacity 0.25s ease;
}

button:focus-visible {
  outline: 2.5px solid #0d9488;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(13, 148, 136, 0.15);
}

button:hover {
  background: linear-gradient(135deg, #14b8a6, #0d9488);
  box-shadow: 0 4px 16px rgba(13, 148, 136, 0.3);
  transform: translateY(-2px);
}

button:hover::after {
  opacity: 1;
}

button:active {
  transform: scale(0.97);
}

.ghost {
  border-color: #99f6e4;
  background: #ffffff;
  color: #0d9488;
}

.ghost:hover {
  background: #f0fdfb;
  border-color: #5eead4;
  color: #0d9488;
}

.danger {
  border-color: #f0c8bd;
  background: #ffffff;
  color: #9d3e2d;
}

.danger:hover {
  background: #fef7f5;
  border-color: #e4a090;
}

.backup-actions {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.tip {
  margin: 12px 0 0;
  color: #5f7188;
  font-size: 12px;
  padding: 8px 12px;
  background: #f0fdfb;
  border-radius: 8px;
  border: 1px solid #d1e8e4;
}

@media (max-width: 980px) {
  .backup-actions {
    grid-template-columns: 1fr;
  }
}
</style>
