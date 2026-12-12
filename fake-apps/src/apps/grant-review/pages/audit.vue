<template>
  <GrantReviewShell subtitle="Operation Records and Compliance Tracking" title="Audit Log">
    <main class="grant-review-content" data-testid="grant-review-audit">
      <section class="grant-review-card">
        <!-- Filter Bar -->
        <div class="audit-toolbar">
          <div class="toolbar-left">
            <input
              :value="store.auditKeyword"
              class="grant-review-input"
              data-testid="gr-audit-search"
              placeholder="Search operator, action or target"
              type="text"
              @input="store.setAuditFilters({ keyword: $event.target.value })"
            >
            <select
              :value="store.auditLevel"
              class="grant-review-select"
              data-testid="gr-audit-level-filter"
              @change="store.setAuditFilters({ level: $event.target.value })"
            >
              <option value="all">All Levels</option>
              <option value="info">Info</option>
              <option value="warning">Warning</option>
              <option value="error">Error</option>
            </select>
          </div>
          <div class="toolbar-right">
            <span class="log-count">Total {{ filteredLogs.length }} entries</span>
          </div>
        </div>

        <!-- Log List -->
        <div class="audit-timeline">
          <div
            v-for="log in filteredLogs"
            :key="log.id"
            class="audit-entry"
            :class="`level-${log.level}`"
            :data-testid="`gr-audit-log-${log.id}`"
          >
            <div class="audit-entry-time">{{ log.timestamp }}</div>
            <div class="audit-entry-content">
              <div class="entry-header">
                <span class="entry-user">{{ log.userName }}</span>
                <span class="entry-action">{{ log.action }}</span>
                <span class="entry-target">{{ log.target }}</span>
              </div>
              <div class="entry-detail">{{ log.detail }}</div>
            </div>
            <div class="audit-entry-level">
              <span class="level-badge">{{ levelLabel(log.level) }}</span>
            </div>
          </div>
        </div>

        <div v-if="filteredLogs.length === 0" class="empty-state">
          <p>No matching audit logs</p>
        </div>
      </section>
    </main>
  </GrantReviewShell>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import GrantReviewShell from '@/apps/grant-review/components/GrantReviewShell.vue'
  import { useGrantReviewStore } from '@/apps/grant-review/stores/grantReview'

  const store = useGrantReviewStore()
  const filteredLogs = computed(() => {
    const kw = String(store.auditKeyword || '').toLowerCase()
    return store.auditLogs.filter(log => {
      const matchesLevel = store.auditLevel === 'all' || log.level === store.auditLevel
      const haystack = [log.userName, log.action, log.target, log.detail].join(' ').toLowerCase()
      const matchesKeyword = !kw || haystack.includes(kw)
      return matchesLevel && matchesKeyword
    })
  })

  function levelLabel (level) {
    const map = { info: 'Info', warning: 'Warning', error: 'Error' }
    return map[level] || level
  }

  onMounted(() => {
    store.bootstrap()
    store.markAuditPageVisited()
  })
</script>

<style scoped>
.audit-toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}
.toolbar-left {
  display: flex;
  gap: 12px;
  flex: 1;
}
.toolbar-left input {
  flex: 1;
}
.toolbar-right {
  display: flex;
  align-items: center;
}
.log-count {
  font-size: 14px;
  color: #666;
}
.audit-timeline {
  display: flex;
  flex-direction: column;
  gap: 0;
}
.audit-entry {
  display: flex;
  gap: 16px;
  padding: 12px 0;
  border-bottom: 1px solid #eee;
}
.audit-entry:last-child {
  border-bottom: none;
}
.audit-entry-time {
  min-width: 140px;
  font-size: 12px;
  color: #888;
  font-family: monospace;
}
.audit-entry-content {
  flex: 1;
}
.entry-header {
  display: flex;
  gap: 8px;
  align-items: center;
  margin-bottom: 4px;
}
.entry-user {
  font-weight: 600;
  color: #333;
}
.entry-action {
  color: #1976d2;
  font-size: 14px;
}
.entry-target {
  font-family: monospace;
  font-size: 12px;
  background: #f5f5f5;
  padding: 2px 6px;
  border-radius: 4px;
  color: #666;
}
.entry-detail {
  font-size: 13px;
  color: #555;
}
.audit-entry-level {
  min-width: 60px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
}
.level-badge {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 4px;
  font-size: 12px;
}
.level-info {
  background: #e3f2fd;
  color: #1976d2;
}
.level-warning {
  background: #fff3e0;
  color: #f57c00;
}
.level-error {
  background: #ffebee;
  color: #d32f2f;
}
.empty-state {
  padding: 40px;
  text-align: center;
  color: #888;
}
</style>
