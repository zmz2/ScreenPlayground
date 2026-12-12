<template>
  <section class="import-export-page">
    <header class="page-header">
      <button class="back-btn" type="button" @click="router.back()">
        <svg
          fill="none"
          height="20"
          stroke="currentColor"
          stroke-width="2"
          viewBox="0 0 24 24"
          width="20"
        ><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
      </button>
      <h1>Import / Export</h1>
    </header>

    <div class="intro-text">Supports CSV, JSON, 1Password, Bitwarden and other formats</div>

    <section class="import-section">
      <h3>Import Data</h3>
      <div class="format-grid">
        <div v-for="fmt in importFormats" :key="fmt.name" class="format-card" @click="selectImport(fmt)">
          <span class="format-icon">{{ fmt.icon }}</span>
          <strong>{{ fmt.name }}</strong>
          <small>{{ fmt.desc }}</small>
        </div>
      </div>
    </section>

    <section class="export-section">
      <h3>Export Data</h3>
      <div class="export-options">
        <button
          v-for="opt in exportOptions"
          :key="opt.name"
          class="export-btn"
          type="button"
          @click="doExport(opt)"
        >
          <span class="export-icon">{{ opt.icon }}</span>
          <div class="export-info">
            <strong>{{ opt.name }}</strong>
            <small>{{ opt.desc }}</small>
          </div>
        </button>
      </div>
    </section>

    <section v-if="progress.show" class="progress-card">
      <div class="progress-bar"><div class="progress-fill" :style="{ width: progress.percent + '%' }" /></div>
      <p>{{ progress.text }}</p>
    </section>
  </section>
</template>

<script setup>
  const router = useRouter()

  const progress = reactive({ show: false, percent: 0, text: '' })

  const importFormats = [
    { name: 'CSV', icon: '📊', desc: 'Comma-separated values' },
    { name: 'JSON', icon: '📋', desc: 'Structured data' },
    { name: '1Password', icon: '🔑', desc: '1Password export' },
    { name: 'Bitwarden', icon: '🛡️', desc: 'Bitwarden export' },
  ]

  const exportOptions = [
    { name: 'Export as CSV', icon: '📊', desc: 'Spreadsheet compatible' },
    { name: 'Export as JSON', icon: '📋', desc: 'Structured backup' },
    { name: 'Encrypted Backup', icon: '🔒', desc: 'AES-256 encryption' },
  ]

  function selectImport (fmt) {
    progress.show = true
    progress.percent = 0
    progress.text = `Importing ${fmt.name} format...`
    const timer = setInterval(() => {
      progress.percent += 20
      if (progress.percent >= 100) {
        clearInterval(timer)
        progress.text = `${fmt.name} import complete!`
        setTimeout(() => {
          progress.show = false
        }, 1500)
      }
    }, 400)
  }

  function doExport (opt) {
    progress.show = true
    progress.percent = 0
    progress.text = `${opt.name} in progress...`
    const timer = setInterval(() => {
      progress.percent += 25
      if (progress.percent >= 100) {
        clearInterval(timer)
        progress.text = `${opt.name} complete!`
        setTimeout(() => {
          progress.show = false
        }, 1500)
      }
    }, 300)
  }
</script>

<style scoped>
.import-export-page { min-height: calc(100vh - 24px); padding: 18px; padding-bottom: 80px; background: linear-gradient(180deg, #070d1a, #0c1526 48%, #e2e8ee 48%, #edf1f5 100%); color: #e4ecf7; }
.page-header { display: flex; align-items: center; gap: 12px; margin-bottom: 20px; }
.back-btn { background: none; border: none; cursor: pointer; color: #c9973a; }
.page-header h1 { margin: 0; font-size: 20px; }
.intro-text { font-size: 13px; color: #7a90a8; margin-bottom: 20px; }

h3 { margin: 0 0 12px; font-size: 16px; }
.import-section { margin-bottom: 24px; }

.format-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
.format-card { background: rgba(10,18,32,0.9); border: 1px solid rgba(201,151,58,0.15); border-radius: 14px; padding: 16px; text-align: center; cursor: pointer; }
.format-card:hover { border-color: rgba(201,151,58,0.3); }
.format-icon { font-size: 28px; }
.format-card strong { display: block; margin: 8px 0 4px; }
.format-card small { color: #7a90a8; font-size: 11px; }

.export-options { display: grid; gap: 10px; }
.export-btn { display: flex; align-items: center; gap: 14px; background: rgba(10,18,32,0.9); border: 1px solid rgba(201,151,58,0.15); border-radius: 14px; padding: 16px; cursor: pointer; color: #e4ecf7; width: 100%; text-align: left; }
.export-btn:hover { border-color: rgba(201,151,58,0.3); }
.export-icon { font-size: 24px; }
.export-info { display: flex; flex-direction: column; }
.export-info strong { font-size: 14px; }
.export-info small { color: #7a90a8; font-size: 12px; }

.progress-card { background: rgba(10,18,32,0.9); border-radius: 14px; padding: 16px; border: 1px solid rgba(201,151,58,0.2); margin-top: 16px; }
.progress-bar { height: 6px; background: rgba(255,255,255,0.1); border-radius: 3px; overflow: hidden; margin-bottom: 8px; }
.progress-fill { height: 100%; background: linear-gradient(90deg, #c9973a, #e8b95c); border-radius: 3px; transition: width 0.3s; }
.progress-card p { margin: 0; font-size: 13px; color: #7a90a8; }
</style>
