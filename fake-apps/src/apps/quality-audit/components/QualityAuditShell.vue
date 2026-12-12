<template>
  <section class="qa-root" data-testid="quality-audit-shell">
    <v-layout class="qa-layout">
      <v-app-bar class="qa-appbar" flat height="78">
        <div class="qa-appbar-inner">
          <v-btn
            v-if="!display.mdAndUp"
            class="qa-menu-btn"
            icon="mdi-menu"
            variant="text"
            @click="drawer = !drawer"
          />

          <div class="qa-brand">
            <p class="qa-eyebrow">quality-audit · Quality Audit</p>
            <h1 class="qa-h1">Inspection & Release Workspace</h1>
            <p class="qa-subtitle">{{ store.orgName }} · {{ store.siteName }} · {{ store.productLine }}</p>
          </div>

          <div class="qa-meta">
            <v-chip class="qa-chip" label size="small" variant="tonal">
              Batch
              <strong class="qa-chip-strong">{{ store.batchLabel }}</strong>
            </v-chip>
            <v-chip class="qa-chip" label size="small" variant="tonal">
              Refresh
              <strong class="qa-chip-strong">{{ store.refreshedAt }}</strong>
            </v-chip>
            <v-chip class="qa-chip qa-chip-tone" label size="small" variant="tonal">
              Risk
              <strong class="qa-chip-strong">{{ store.openNcCount }} items pending closure</strong>
            </v-chip>
          </div>

          <div class="qa-actions">
            <v-btn class="qa-btn qa-btn-primary" variant="flat" @click="router.push('/apps/quality-audit/release-decision')">
              Release Decision
            </v-btn>
          </div>
        </div>
      </v-app-bar>

      <v-navigation-drawer
        v-model="drawer"
        class="qa-drawer"
        :permanent="display.mdAndUp.value"
        :temporary="!display.mdAndUp.value"
        width="360"
      >
        <div class="qa-drawer-body">
          <v-card class="qa-card" variant="outlined">
            <v-card-title class="qa-card-title">Navigation</v-card-title>
            <v-card-text class="qa-card-text">
              <v-list class="qa-nav" density="compact" nav>
                <v-list-item
                  v-for="item in navItems"
                  :key="item.id"
                  :active="isActive(item.path)"
                  :data-testid="'qa-nav-' + item.id"
                  rounded="lg"
                  @click="handleNavClick(item)"
                >
                  <template #prepend>
                    <v-icon class="qa-nav-ic" size="18">{{ item.icon }}</v-icon>
                  </template>
                  <v-list-item-title class="qa-nav-title">{{ item.label }}</v-list-item-title>
                  <v-list-item-subtitle class="qa-nav-subtitle">{{ item.note }}</v-list-item-subtitle>
                </v-list-item>
              </v-list>
            </v-card-text>
          </v-card>

          <v-card class="qa-card mt-4" variant="outlined">
            <v-card-title class="qa-card-title">
              Recent Activities
              <span class="qa-card-badge">{{ store.actionFeed.length }}</span>
            </v-card-title>
            <v-card-text class="qa-card-text">
              <div class="qa-feed">
                <article v-for="item in store.actionFeed.slice(0, 6)" :key="item.id" class="qa-feed-item">
                  <strong class="qa-feed-title">{{ item.title }}</strong>
                  <p class="qa-feed-detail">{{ item.detail }}</p>
                  <small class="qa-feed-time">{{ item.time }}</small>
                </article>
                <p v-if="store.actionFeed.length === 0" class="qa-empty">Actions are automatically recorded starting from inspection.</p>
              </div>
            </v-card-text>
          </v-card>

          <v-card v-if="debugTaskActions" class="qa-card mt-4" variant="outlined">
            <v-card-title class="qa-card-title">Task Actions</v-card-title>
            <v-card-text class="qa-task-actions">
              <div class="qa-task-group">
                <p class="qa-task-group-label">Navigation</p>
                <div class="qa-task-btns">
                  <button type="button" class="qa-task-btn" data-testid="qa-act-navigate-to-inspection-list" @click="store.navigateToInspectionList()">Nav Inspection List</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-navigate-to-non-conformance" @click="store.navigateToNonConformance()">Nav NC</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-navigate-to-rectification" @click="store.navigateToRectification()">Nav Rectification</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-navigate-to-create-inspection" @click="store.navigateToCreateInspection()">Nav Create Inspection</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-navigate-to-rectification-list" @click="store.navigateToRectificationList()">Nav Rectification List</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-navigate-to-release-judgment" @click="store.navigateToReleaseJudgment()">Nav Release Judgment</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-navigate-to-audit-tracking" @click="store.navigateToAuditTracking()">Nav Audit Tracking</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-navigate-to-report-module" @click="store.navigateToReportModule()">Nav Report Module</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-navigate-to-evidence-center" @click="store.navigateToEvidenceCenter()">Nav Evidence Center</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-navigate-audit-log" @click="store.navigateAuditLog()">Nav Audit Log</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-open-audit-trail" @click="emitEvent('open_audit_trail')">Open Audit Trail</button>
                </div>
              </div>

              <div class="qa-task-group">
                <p class="qa-task-group-label">Identification</p>
                <div class="qa-task-btns">
                  <button type="button" class="qa-task-btn" data-testid="qa-act-identify-highest-severity" @click="store.identifyHighestSeverity()">Identify High Severity</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-identify-lowest-completion" @click="store.identifyLowestCompletion()">Identify Low Completion</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-identify-highest-severity-finding" @click="store.identifyHighestSeverityFinding()">Identify High Severity Finding</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-find-most-recent-modification" @click="store.findMostRecentModification()">Find Recent Modification</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-find-inspection-max-evidence" @click="store.findInspectionMaxEvidence()">Find Max Evidence</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-identify-orphaned-evidence" @click="store.identifyOrphanedEvidence()">Identify Orphaned Evidence</button>
                </div>
              </div>

              <div class="qa-task-group">
                <p class="qa-task-group-label">Form Actions</p>
                <div class="qa-task-btns">
                  <button type="button" class="qa-task-btn" data-testid="qa-act-fill-location-field" @click="store.fillLocationField()">Fill Location</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-fill-date-field" @click="store.fillDateField()">Fill Date</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-fill-inspector-name" @click="store.fillInspectorName()">Fill Inspector</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-select-inspection-type" @click="emitEvent('select_inspection_type')">Select Inspection Type</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-add-first-finding" @click="emitEvent('add_first_finding')">Add First Finding</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-add-second-finding" @click="emitEvent('add_second_finding')">Add Second Finding</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-submit-inspection-record" @click="emitEvent('submit_inspection_record')">Submit Inspection Record</button>
                </div>
              </div>

              <div class="qa-task-group">
                <p class="qa-task-group-label">Task & Evidence</p>
                <div class="qa-task-btns">
                  <button type="button" class="qa-task-btn" data-testid="qa-act-upload-evidence" @click="store.uploadEvidence()">Upload Evidence</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-mark-as-completed" @click="store.markAsCompleted()">Mark Completed</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-list-all-evidence-files" @click="store.listAllEvidenceFiles()">List All Evidence</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-cross-reference-audit-trail" @click="store.crossReferenceAuditTrail()">Cross Ref Audit Trail</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-generate-discrepancy-report" @click="store.generateDiscrepancyReport()">Generate Discrepancy</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-attempt-orphaned-file-linking" @click="store.attemptOrphanedFileLinking()">Attempt Orphan Link</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-add-completion-note" @click="emitEvent('add_completion_note')">Add Completion Note</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-open-evidence-center" @click="emitEvent('open_evidence_center')">Open Evidence Center</button>
                </div>
              </div>

              <div class="qa-task-group">
                <p class="qa-task-group-label">NC & Verification</p>
                <div class="qa-task-btns">
                  <button type="button" class="qa-task-btn" data-testid="qa-act-assign-responsible-person" @click="store.assignResponsiblePerson()">Assign Responsible</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-monitor-nc-status" @click="store.monitorNcStatus()">Monitor NC Status</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-review-rectification-evidence" @click="store.reviewRectificationEvidence()">Review Rect Evidence</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-update-inspection-to-closed" @click="store.updateInspectionToClosed()">Update to Closed</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-create-nc-record" @click="emitEvent('create_nc_record')">Create NC Record</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-create-inspection-record" @click="emitEvent('create_inspection_record')">Create Inspection Record</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-add-three-findings" @click="emitEvent('add_three_findings')">Add Three Findings</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-add-closure-summary" @click="emitEvent('add_closure_summary')">Add Closure Summary</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-open-inspection-detail" @click="emitEvent('open_inspection_detail')">Open Inspection Detail</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-open-nc-detail" @click="emitEvent('open_nc_detail')">Open NC Detail</button>
                </div>
              </div>

              <div class="qa-task-group">
                <p class="qa-task-group-label">Filter & Sort</p>
                <div class="qa-task-btns">
                  <button type="button" class="qa-task-btn" data-testid="qa-act-sort-records-by-date" @click="emitEvent('sort_records_by_date')">Sort By Date</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-filter-in-progress-tasks" @click="emitEvent('filter_in_progress_tasks')">Filter In Progress</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-filter-overdue-items" @click="emitEvent('filter_overdue_items')">Filter Overdue</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-select-oldest-overdue" @click="emitEvent('select_oldest_overdue')">Select Oldest Overdue</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-filter-completed-with-judgment" @click="emitEvent('filter_completed_with_judgment')">Filter Completed Judgment</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-select-most-recent" @click="emitEvent('select_most_recent')">Select Most Recent</button>
                </div>
              </div>

              <div class="qa-task-group">
                <p class="qa-task-group-label">Report & Judgment</p>
                <div class="qa-task-btns">
                  <button type="button" class="qa-task-btn" data-testid="qa-act-extract-judgment-details" @click="store.extractJudgmentDetails()">Extract Judgment</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-search-by-inspection-code" @click="store.searchByInspectionCode()">Search By Code</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-generate-summary-statistics" @click="store.generateSummaryStatistics()">Generate Summary</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-export-report" @click="store.exportReport()">Export Report</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-preview-report-completeness" @click="store.previewReportCompleteness()">Preview Report</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-set-date-range-current-month" @click="emitEvent('set_date_range_current_month')">Set Date Range</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-create-nc-grouping-section" @click="emitEvent('create_nc_grouping_section')">Create NC Grouping</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-add-rectification-overview" @click="emitEvent('add_rectification_overview')">Add Rect Overview</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-verify-exported-content" @click="emitEvent('verify_exported_content')">Verify Export</button>
                  <button type="button" class="qa-task-btn" data-testid="qa-act-verify-evidence-accessibility" @click="emitEvent('verify_evidence_accessibility')">Verify Evidence Access</button>
                </div>
              </div>
            </v-card-text>
          </v-card>
        </div>
      </v-navigation-drawer>

      <v-main class="qa-main">
        <v-container class="qa-container" fluid>
          <slot />
        </v-container>
      </v-main>
    </v-layout>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useDisplay } from 'vuetify'
  import { qualityAuditNavItems } from '@/apps/quality-audit/data/qualityAuditMock'
  import { useQualityAuditStore } from '@/apps/quality-audit/stores/qualityAudit'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const route = useRoute()
  const debugTaskActions = computed(() => String(route.query.debug_task_actions || '') === '1')
  const store = useQualityAuditStore()
  const display = useDisplay()

  const drawer = ref(false)

  const navItems = computed(() => {
    const iconMap = {
      'index': 'mdi-view-dashboard-outline',
      'inspection': 'mdi-clipboard-text-outline',
      'nonconformity': 'mdi-alert-octagon-outline',
      'corrective-action': 'mdi-wrench-clock-outline',
      'evidence-archive': 'mdi-folder-search-outline',
      'release-decision': 'mdi-shield-check-outline',
    }
    return qualityAuditNavItems.map(item => ({ ...item, icon: iconMap[item.id] || 'mdi-circle-small' }))
  })

  onMounted(() => {
    store.bootstrap({ force: String(route.query.fresh || '') === '1' })
    drawer.value = display.mdAndUp.value
  })

  function isActive (path) {
    const current = String(route.path || '')
    if (path === '/apps/quality-audit') return current === path
    return current === path || current.startsWith(`${path}/`)
  }

  function handleNavClick (item) {
    router.push(item.path)
  }

  function emitEvent (actionName) {
    eventBus.emit('apps:quality-audit:' + actionName, { action: actionName })
  }
</script>

<style scoped>
.qa-root {
  --qa-ink: #0a1f37;
  --qa-muted: rgba(10, 31, 55, 0.68);
  --qa-border: rgba(12, 67, 130, 0.18);
  --qa-surface: rgba(255, 255, 255, 0.92);
  --qa-surface-2: rgba(245, 250, 255, 0.92);
  --qa-blue: #0a6cff;
  --qa-blue-2: #00b3ff;
  min-height: 100vh;
  background:
    radial-gradient(900px 520px at 14% 0%, rgba(10, 108, 255, 0.16), transparent 55%),
    radial-gradient(760px 420px at 88% 16%, rgba(0, 179, 255, 0.14), transparent 60%),
    linear-gradient(180deg, #f6fbff 0%, #edf4ff 100%);
  color: var(--qa-ink);
}

.qa-layout {
  min-height: 100vh;
}

.qa-appbar {
  background: rgba(250, 252, 255, 0.86);
  border-bottom: 1px solid var(--qa-border);
  backdrop-filter: blur(10px);
}

.qa-appbar-inner {
  width: 100%;
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1.2fr) auto;
  align-items: start;
  gap: 14px;
  padding: 10px 18px;
  position: relative;
}

.qa-menu-btn {
  position: absolute;
  left: 8px;
  top: 8px;
  border-radius: 12px;
}

.qa-brand {
  min-width: 0;
}

.qa-eyebrow {
  margin: 0;
  font-size: 0.72rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: rgba(10, 108, 255, 0.78);
}

.qa-h1 {
  margin: 4px 0 0;
  font-size: clamp(22px, 2.2vw, 30px);
  letter-spacing: -0.03em;
}

.qa-subtitle {
  margin: 6px 0 0;
  color: var(--qa-muted);
  font-size: 0.9rem;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.qa-meta {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.qa-chip {
  border: 1px solid rgba(12, 67, 130, 0.14);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(240, 247, 255, 0.92));
  color: rgba(10, 31, 55, 0.86);
}

.qa-chip-tone {
  border-color: rgba(10, 108, 255, 0.28);
}

.qa-chip-strong {
  margin-left: 8px;
  color: rgba(10, 108, 255, 0.9);
  font-weight: 800;
}

.qa-actions {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.qa-btn {
  border-radius: 12px;
}

.qa-btn-primary {
  background: linear-gradient(135deg, rgba(10, 108, 255, 0.94), rgba(0, 179, 255, 0.92));
  color: white;
  box-shadow: 0 14px 30px rgba(10, 108, 255, 0.18);
}

.qa-drawer {
  background: rgba(248, 252, 255, 0.78);
  border-right: 1px solid var(--qa-border);
  backdrop-filter: blur(10px);
}

.qa-drawer-body {
  padding: 16px 16px 20px;
}

.qa-card {
  border-radius: 18px;
  border-color: var(--qa-border);
  background: var(--qa-surface);
}

.qa-card-title {
  font-weight: 850;
  letter-spacing: -0.02em;
}

.qa-card-badge {
  margin-left: 10px;
  padding: 2px 10px;
  border-radius: 999px;
  border: 1px solid rgba(10, 108, 255, 0.18);
  background: rgba(10, 108, 255, 0.08);
  color: rgba(10, 108, 255, 0.9);
  font-weight: 800;
  font-size: 0.86rem;
}

.qa-nav-title {
  font-weight: 700;
}

.qa-nav-subtitle {
  color: rgba(10, 31, 55, 0.62);
}

.qa-nav-ic {
  color: rgba(10, 108, 255, 0.8);
}

.qa-feed {
  display: grid;
  gap: 10px;
}

.qa-feed-item {
  padding: 10px 10px 9px;
  border: 1px solid rgba(12, 67, 130, 0.12);
  border-radius: 14px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.92), rgba(245, 250, 255, 0.92));
}

.qa-feed-title {
  display: block;
  color: rgba(10, 31, 55, 0.92);
}

.qa-feed-detail {
  margin: 6px 0 0;
  color: rgba(10, 31, 55, 0.66);
}

.qa-feed-time {
  display: block;
  margin-top: 8px;
  color: rgba(10, 31, 55, 0.5);
}

.qa-empty {
  margin: 0;
  color: rgba(10, 31, 55, 0.6);
}

.qa-container {
  padding: 18px 18px 26px;
}

.qa-task-actions {
  display: grid;
  gap: 12px;
  max-height: 520px;
  overflow-y: auto;
}

.qa-task-group {
  display: grid;
  gap: 6px;
}

.qa-task-group-label {
  margin: 0;
  font-size: 0.72rem;
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: rgba(10, 108, 255, 0.7);
  font-weight: 700;
}

.qa-task-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.qa-task-btn {
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid rgba(12, 67, 130, 0.18);
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.95), rgba(240, 247, 255, 0.9));
  color: rgba(10, 31, 55, 0.88);
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  transition: background 0.15s;
}

.qa-task-btn:hover {
  background: linear-gradient(180deg, rgba(10, 108, 255, 0.12), rgba(255, 255, 255, 0.95));
  border-color: rgba(10, 108, 255, 0.35);
}
</style>
