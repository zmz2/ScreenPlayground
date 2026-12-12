<template>
  <QualityAuditShell>
    <QualityAuditSplitPane>
      <template #list>
        <v-card class="qa-card" variant="outlined">
          <v-card-title class="qa-card-title">Inspection List</v-card-title>
          <v-card-text>
            <v-list density="compact" nav>
              <v-list-item
                  v-for="insp in store.inspections"
                  :key="insp.id"
                  :active="insp.id === store.selectedInspectionId"
                  :data-testid="'qa-inspection-row-' + insp.id"
                  rounded="lg"
                  @click="store.selectInspection(insp.id)"
                >
                <template #prepend>
                  <v-icon class="qa-ic" size="18">mdi-clipboard-text-outline</v-icon>
                </template>
                <v-list-item-title class="qa-list-title">{{ insp.title }}</v-list-item-title>
                <v-list-item-subtitle class="qa-list-sub">
                  {{ insp.station }} · {{ insp.date }} · {{ insp.inspector }}
                </v-list-item-subtitle>
                <template #append>
                  <QualityAuditStatusChip :value="insp.status" />
                </template>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>

        <v-card class="qa-card" variant="outlined">
          <v-card-title class="qa-card-title">Check Statistics</v-card-title>
          <v-card-text class="qa-stats">
            <div class="qa-mini">
              <p class="qa-mini-k">PASS</p>
              <p class="qa-mini-v">{{ store.selectedInspectionChecklistStats.pass }}</p>
            </div>
            <div class="qa-mini">
              <p class="qa-mini-k">FAIL</p>
              <p class="qa-mini-v">{{ store.selectedInspectionChecklistStats.fail }}</p>
            </div>
            <div class="qa-mini">
              <p class="qa-mini-k">NA</p>
              <p class="qa-mini-v">{{ store.selectedInspectionChecklistStats.na }}</p>
            </div>
            <div class="qa-mini">
              <p class="qa-mini-k">Total</p>
              <p class="qa-mini-v">{{ store.selectedInspectionChecklistStats.total }}</p>
            </div>
          </v-card-text>
        </v-card>
      </template>

      <v-card class="qa-card" variant="outlined">
        <v-card-title class="qa-card-title">
          Inspection Checklist
          <v-spacer />
          <QualityAuditStatusChip :value="store.selectedInspection?.status || ''" />
        </v-card-title>
        <v-card-text v-if="store.selectedInspection">
          <div class="qa-summary">
            <div class="qa-summary-row">
              <span class="qa-k">Station</span>
              <span class="qa-v">{{ store.selectedInspection.station }}</span>
            </div>
            <div class="qa-summary-row">
              <span class="qa-k">Batch</span>
              <span class="qa-v">{{ store.selectedInspection.lot }}</span>
            </div>
            <div class="qa-summary-row">
              <span class="qa-k">Date</span>
              <span class="qa-v">{{ store.selectedInspection.date }}</span>
            </div>
            <div class="qa-summary-row">
              <span class="qa-k">Inspector</span>
              <span class="qa-v">{{ store.selectedInspection.inspector }}</span>
            </div>
          </div>

          <v-divider class="my-3" />

          <v-data-table
            class="qa-table"
            density="comfortable"
            :headers="headers"
            item-key="id"
            :items="store.selectedInspection.checklist"
          >
            <template #item.result="{ item }">
              <div class="qa-result">
                <v-btn-toggle
                  class="qa-toggle"
                  divided
                  :model-value="item.result"
                  rounded="lg"
                  @update:model-value="val => store.setChecklistResult(store.selectedInspection.id, item.id, val)"
                >
                  <v-btn size="small" value="PASS" :data-testid="'qa-checklist-' + item.id + '-pass'">PASS</v-btn>
                  <v-btn size="small" value="FAIL" :data-testid="'qa-checklist-' + item.id + '-fail'">FAIL</v-btn>
                  <v-btn size="small" value="NA" :data-testid="'qa-checklist-' + item.id + '-na'">NA</v-btn>
                </v-btn-toggle>
                <QualityAuditStatusChip :value="item.result" />
              </div>
            </template>
            <template #item.remark="{ item }">
              <v-text-field
                density="compact"
                hide-details
                :model-value="item.remark"
                placeholder="Record findings/notes"
                variant="outlined"
                @update:model-value="val => store.setChecklistRemark(store.selectedInspection.id, item.id, val)"
              />
            </template>
            <template #item.actions="{ item }">
              <v-btn
                :disabled="item.result !== 'FAIL'"
                size="small"
                variant="outlined"
                :data-testid="'qa-register-nc-' + item.id"
                @click="openNcFromItem(item)"
              >
                Register NC
              </v-btn>
            </template>
          </v-data-table>

          <v-alert class="qa-tip" color="primary" variant="tonal">
            Tip: Switching a checkpoint to FAIL will auto-generate an NC draft, which you can continue to process in NC Registration / Corrective Action / Evidence Center / Release Decision.
          </v-alert>
        </v-card-text>
        <v-card-text v-else>
          <QualityAuditEmptyState body="Please select an inspection from the left." title="No Inspection Selected" />
        </v-card-text>
      </v-card>
    </QualityAuditSplitPane>
  </QualityAuditShell>
</template>

<script setup>
  import { useRouter } from 'vue-router'
  import QualityAuditEmptyState from '@/apps/quality-audit/components/QualityAuditEmptyState.vue'
  import QualityAuditShell from '@/apps/quality-audit/components/QualityAuditShell.vue'
  import QualityAuditSplitPane from '@/apps/quality-audit/components/QualityAuditSplitPane.vue'
  import QualityAuditStatusChip from '@/apps/quality-audit/components/QualityAuditStatusChip.vue'
  import { useQualityAuditStore } from '@/apps/quality-audit/stores/qualityAudit'

  const router = useRouter()
  const store = useQualityAuditStore()

  const headers = [
    { title: 'Area', key: 'area', width: 90 },
    { title: 'Checkpoint', key: 'checkpoint', width: 160 },
    { title: 'Requirement', key: 'requirement' },
    { title: 'Result', key: 'result', width: 260 },
    { title: 'Remark', key: 'remark', width: 260 },
    { title: 'Actions', key: 'actions', width: 160 },
  ]

  function openNcFromItem (item) {
    const insp = store.selectedInspection
    if (!insp) return
    const nc = store.createNcFromChecklist({ inspectionId: insp.id, checklistItemId: item.id })
    if (nc) router.push('/apps/quality-audit/nonconformity')
  }
</script>

<style scoped>
.qa-card {
  border-radius: 18px;
  border-color: rgba(12, 67, 130, 0.18);
  background: rgba(255, 255, 255, 0.92);
}

.qa-card-title {
  font-weight: 850;
  letter-spacing: -0.02em;
}

.qa-list-title {
  font-weight: 750;
}

.qa-list-sub {
  color: rgba(10, 31, 55, 0.62);
}

.qa-ic {
  color: rgba(10, 108, 255, 0.8);
}

.qa-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.qa-mini {
  padding: 10px 10px 9px;
  border-radius: 16px;
  border: 1px solid rgba(12, 67, 130, 0.14);
  background: linear-gradient(180deg, rgba(10, 108, 255, 0.07), rgba(255, 255, 255, 0.92));
}

.qa-mini-k {
  margin: 0;
  color: rgba(10, 31, 55, 0.58);
  font-size: 0.86rem;
}

.qa-mini-v {
  margin: 6px 0 0;
  font-weight: 900;
  letter-spacing: -0.02em;
  color: rgba(10, 31, 55, 0.92);
}

.qa-summary {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.qa-summary-row {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 12px;
  border-radius: 16px;
  border: 1px solid rgba(12, 67, 130, 0.12);
  background: rgba(245, 250, 255, 0.88);
}

.qa-k {
  color: rgba(10, 31, 55, 0.58);
}

.qa-v {
  font-weight: 750;
  color: rgba(10, 31, 55, 0.9);
}

.qa-table {
  border-radius: 16px;
  border: 1px solid rgba(12, 67, 130, 0.12);
  overflow: hidden;
}

.qa-result {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.qa-toggle {
  border: 1px solid rgba(12, 67, 130, 0.14);
  background: rgba(255, 255, 255, 0.9);
}

.qa-tip {
  margin-top: 14px;
  border-radius: 16px;
}
</style>
