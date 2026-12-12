<template>
  <QualityAuditShell>
    <div class="qa-page">
      <header class="qa-head">
        <div>
          <p class="qa-kicker">Overview</p>
          <h2 class="qa-h2">Connect Inspection, NC, Evidence & Release into a Closed Loop</h2>
          <p class="qa-lede">
            Left navigation for module location, left-list-right-detail workflow layout within pages, ideal for demonstrating "Register-Advance-Verify-Decide".
          </p>
        </div>
        <div class="qa-head-actions">
          <v-btn class="qa-btn" :loading="resetting" variant="outlined" @click="handleReset">Reset Demo</v-btn>
          <v-btn class="qa-btn qa-btn-primary" :loading="navigating" variant="flat" @click="goToInspection">
            {{ navigating ? 'Navigating...' : 'Go to Inspection' }}
          </v-btn>
        </div>
      </header>

      <section class="qa-kpis">
        <v-card class="qa-card" variant="outlined">
          <v-card-text>
            <p class="qa-stat-label">Inspection</p>
            <p class="qa-stat-value">{{ store.inspectionStats.running }} / {{ store.inspectionStats.all }}</p>
            <p class="qa-stat-note">In Progress / Total</p>
          </v-card-text>
        </v-card>
        <v-card class="qa-card" variant="outlined">
          <v-card-text>
            <p class="qa-stat-label">Open NCs</p>
            <p class="qa-stat-value">{{ store.openNcCount }}</p>
            <p class="qa-stat-note">Not Closed</p>
          </v-card-text>
        </v-card>
        <v-card class="qa-card" variant="outlined">
          <v-card-text>
            <p class="qa-stat-label">Evidence</p>
            <p class="qa-stat-value">{{ store.evidences.length }}</p>
            <p class="qa-stat-note">Searchable & Linkable</p>
          </v-card-text>
        </v-card>
        <v-card class="qa-card" variant="outlined">
          <v-card-text>
            <p class="qa-stat-label">Overdue Tasks</p>
            <p class="qa-stat-value">{{ store.overdueTaskCount }}</p>
            <p class="qa-stat-note">CA Tasks</p>
          </v-card-text>
        </v-card>
      </section>

      <QualityAuditSplitPane>
        <template #list>
          <v-card class="qa-card" variant="outlined">
            <v-card-title class="qa-card-title">Release Applications</v-card-title>
            <v-card-text>
              <v-list density="compact" nav>
                <v-list-item
                  v-for="rel in store.releases"
                  :key="rel.id"
                  :active="rel.id === store.selectedReleaseId"
                  rounded="lg"
                  @click="store.selectRelease(rel.id)"
                >
                  <v-list-item-title class="qa-list-title">{{ rel.lot }}</v-list-item-title>
                  <v-list-item-subtitle class="qa-list-sub">
                    {{ rel.product }} · {{ rel.status }}
                  </v-list-item-subtitle>
                </v-list-item>
              </v-list>
              <div class="qa-list-actions">
                <v-btn size="small" variant="text" @click="router.push('/apps/quality-audit/release-decision')">
                  Open Release Decision
                </v-btn>
              </div>
            </v-card-text>
          </v-card>

          <v-card class="qa-card" variant="outlined">
            <v-card-title class="qa-card-title">Quick Access</v-card-title>
            <v-card-text>
              <div class="qa-quick">
                <button class="qa-quick-btn" type="button" @click="router.push('/apps/quality-audit/nonconformity')">
                  <strong>NC Registration</strong>
                  <span>Advance status & timeline</span>
                </button>
                <button class="qa-quick-btn" type="button" @click="router.push('/apps/quality-audit/corrective-action')">
                  <strong>CA Follow-up</strong>
                  <span>Extension, tasks & verification</span>
                </button>
                <button class="qa-quick-btn" type="button" @click="router.push('/apps/quality-audit/evidence-archive')">
                  <strong>Evidence Center</strong>
                  <span>Search, preview & link</span>
                </button>
              </div>
            </v-card-text>
          </v-card>
        </template>

        <v-card class="qa-card" variant="outlined">
          <v-card-title class="qa-card-title">
            Current Release Application
            <v-spacer />
            <QualityAuditStatusChip :value="store.selectedRelease?.status || ''" />
          </v-card-title>
          <v-card-text v-if="store.selectedRelease" class="qa-detail">
            <div class="qa-detail-grid">
              <div>
                <p class="qa-field-k">Batch</p>
                <p class="qa-field-v">{{ store.selectedRelease.lot }}</p>
              </div>
              <div>
                <p class="qa-field-k">Product</p>
                <p class="qa-field-v">{{ store.selectedRelease.product }}</p>
              </div>
              <div>
                <p class="qa-field-k">Requested</p>
                <p class="qa-field-v">{{ store.selectedRelease.requestedBy }} · {{ store.selectedRelease.requestedAt }}</p>
              </div>
              <div>
                <p class="qa-field-k">Approvers</p>
                <p class="qa-field-v">{{ (store.selectedRelease.approvers || []).join(', ') || '-' }}</p>
              </div>
            </div>

            <v-alert class="qa-alert" color="primary" variant="tonal">
              Release Conditions: {{ store.releaseGateReport.checks.filter(c => c.ok).length }} /
              {{ store.releaseGateReport.checks.length }} satisfied.
              <template v-if="store.releaseGateReport.hardFail.length > 0">
                <div class="qa-alert-sub">Hard Fail: {{ store.releaseGateReport.hardFail[0] }}</div>
              </template>
            </v-alert>

            <div class="qa-detail-actions">
              <v-btn class="qa-btn" variant="outlined" @click="router.push('/apps/quality-audit/release-decision')">
                Open Verification & Approval
              </v-btn>
              <v-btn class="qa-btn qa-btn-primary" variant="flat" @click="router.push('/apps/quality-audit/inspection')">
                Back to Inspection
              </v-btn>
            </div>
          </v-card-text>
          <v-card-text v-else>
            <QualityAuditEmptyState body="Please reset mock or create in Release Decision page." title="No Release Applications" />
          </v-card-text>
        </v-card>
      </QualityAuditSplitPane>
    </div>
  </QualityAuditShell>
</template>

<script setup>
  import { ref } from 'vue'
  import { useRouter } from 'vue-router'
  import QualityAuditEmptyState from '@/apps/quality-audit/components/QualityAuditEmptyState.vue'
  import QualityAuditShell from '@/apps/quality-audit/components/QualityAuditShell.vue'
  import QualityAuditSplitPane from '@/apps/quality-audit/components/QualityAuditSplitPane.vue'
  import QualityAuditStatusChip from '@/apps/quality-audit/components/QualityAuditStatusChip.vue'
  import { useQualityAuditStore } from '@/apps/quality-audit/stores/qualityAudit'

  const router = useRouter()
  const store = useQualityAuditStore()

  const resetting = ref(false)
  const navigating = ref(false)

  async function handleReset () {
    if (resetting.value) return
    resetting.value = true
    store.resetDemo()
    setTimeout(() => {
      resetting.value = false
    }, 500)
  }

  function goToInspection () {
    if (navigating.value) return
    navigating.value = true
    setTimeout(() => {
      router.push('/apps/quality-audit/inspection')
      navigating.value = false
    }, 100)
  }
</script>

<style scoped>
.qa-page {
  display: grid;
  gap: 18px;
}

.qa-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  padding: 16px 16px 14px;
  border: 1px solid rgba(12, 67, 130, 0.18);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.92);
}

.qa-kicker {
  margin: 0;
  font-size: 0.72rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: rgba(10, 108, 255, 0.78);
}

.qa-h2 {
  margin: 6px 0 0;
  font-size: 1.3rem;
  letter-spacing: -0.02em;
}

.qa-lede {
  margin: 8px 0 0;
  color: rgba(10, 31, 55, 0.78);
  max-width: 64ch;
}

.qa-head-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.qa-kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.qa-card {
  border-radius: 18px;
  border-color: rgba(12, 67, 130, 0.18);
  background: rgba(255, 255, 255, 0.92);
}

.qa-stat-label {
  margin: 0;
  color: rgba(10, 31, 55, 0.72);
  font-size: 0.86rem;
}

.qa-stat-value {
  margin: 8px 0 0;
  font-weight: 900;
  font-size: 1.4rem;
  letter-spacing: -0.02em;
  color: rgba(10, 31, 55, 0.92);
}

.qa-stat-note {
  margin: 6px 0 0;
  color: rgba(10, 31, 55, 0.74);
}

.qa-btn {
  border-radius: 12px;
}

.qa-btn-primary {
  background: linear-gradient(135deg, rgba(10, 108, 255, 0.94), rgba(0, 179, 255, 0.92));
  color: #fff;
}

.qa-card-title {
  font-weight: 850;
  letter-spacing: -0.02em;
}

.qa-list-title {
  font-weight: 700;
}

.qa-list-sub {
  color: rgba(10, 31, 55, 0.72);
}

.qa-list-actions {
  margin-top: 8px;
  display: flex;
  justify-content: flex-end;
}

.qa-quick {
  display: grid;
  gap: 10px;
}

.qa-quick-btn {
  display: grid;
  gap: 4px;
  text-align: left;
  padding: 12px 12px 11px;
  border-radius: 16px;
  border: 1px solid rgba(12, 67, 130, 0.16);
  background: linear-gradient(180deg, rgba(10, 108, 255, 0.08), rgba(255, 255, 255, 0.92));
  cursor: pointer;
  color: rgba(10, 31, 55, 0.92);
}

.qa-quick-btn strong {
  font-weight: 800;
}

.qa-quick-btn span {
  color: rgba(10, 31, 55, 0.74);
  font-size: 0.92rem;
}

.qa-detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.qa-field-k {
  margin: 0;
  color: rgba(10, 31, 55, 0.72);
  font-size: 0.86rem;
}

.qa-field-v {
  margin: 6px 0 0;
  font-weight: 750;
  color: rgba(10, 31, 55, 0.9);
}

.qa-alert {
  margin-top: 14px;
  border-radius: 16px;
}

.qa-alert-sub {
  margin-top: 6px;
  color: rgba(10, 31, 55, 0.68);
}

.qa-detail-actions {
  margin-top: 14px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

@media (max-width: 1100px) {
  .qa-kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .qa-kpis {
    grid-template-columns: 1fr;
  }
  .qa-head {
    flex-direction: column;
  }
}
</style>
