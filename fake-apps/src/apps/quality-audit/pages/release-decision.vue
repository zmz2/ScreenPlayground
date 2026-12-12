<template>
  <QualityAuditShell>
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
                :data-testid="'qa-release-row-' + rel.id"
                rounded="lg"
                @click="store.selectRelease(rel.id)"
              >
                <template #prepend>
                  <v-icon class="qa-ic" size="18">mdi-shield-check-outline</v-icon>
                </template>
                <v-list-item-title class="qa-list-title">{{ rel.lot }}</v-list-item-title>
                <v-list-item-subtitle class="qa-list-sub">
                  {{ rel.product }} · {{ rel.status }}
                </v-list-item-subtitle>
                <template #append>
                  <QualityAuditStatusChip :value="rel.status" />
                </template>
              </v-list-item>
            </v-list>
          </v-card-text>
        </v-card>

        <v-card class="qa-card" variant="outlined">
          <v-card-title class="qa-card-title">Gate Conclusion</v-card-title>
          <v-card-text>
            <v-alert class="qa-gate" :color="store.releaseGateReport.ok ? 'success' : 'error'" variant="tonal">
              {{ store.releaseGateReport.ok ? 'Passes Release Gate' : 'Does Not Pass Release Gate' }}
              <div class="qa-gate-sub">
                Open NCs: {{ store.releaseGateReport.openNc ?? '-' }}
              </div>
            </v-alert>
          </v-card-text>
        </v-card>
      </template>

      <v-card class="qa-card" variant="outlined">
        <v-card-title class="qa-card-title">
          Release Gate Verification & Approval Decision
          <v-spacer />
          <QualityAuditStatusChip :value="store.selectedRelease?.status || ''" />
        </v-card-title>
        <v-card-text v-if="store.selectedRelease">
          <div class="qa-top">
            <div class="qa-top-row">
              <span class="qa-k">Batch</span>
              <span class="qa-v">{{ store.selectedRelease.lot }}</span>
            </div>
            <div class="qa-top-row">
              <span class="qa-k">Product</span>
              <span class="qa-v">{{ store.selectedRelease.product }}</span>
            </div>
            <div class="qa-top-row">
              <span class="qa-k">Approvers</span>
              <span class="qa-v">{{ (store.selectedRelease.approvers || []).join(', ') || '-' }}</span>
            </div>
          </div>

          <v-divider class="my-3" />

          <v-card class="qa-subcard" variant="outlined">
            <v-card-title class="qa-subtitle">Release Gate (Real-time Check)</v-card-title>
            <v-card-text>
              <v-list density="compact">
                <v-list-item v-for="c in store.releaseGateReport.checks" :key="c.id">
                  <template #prepend>
                    <v-icon :color="c.ok ? 'green' : (c.hard ? 'red' : 'orange')">
                      {{ c.ok ? 'mdi-check-circle-outline' : 'mdi-alert-circle-outline' }}
                    </v-icon>
                  </template>
                  <v-list-item-title class="qa-list-title">{{ c.label }}</v-list-item-title>
                  <v-list-item-subtitle class="qa-list-sub">{{ c.detail }}</v-list-item-subtitle>
                  <template #append>
                    <v-chip :color="c.hard ? 'primary' : 'blue-grey'" label size="x-small" variant="tonal">
                      {{ c.hard ? 'Hard' : 'Concession' }}
                    </v-chip>
                  </template>
                </v-list-item>
              </v-list>

              <v-divider class="my-3" />

              <div class="qa-override">
                <v-switch v-model="overrideEnabled" color="primary" label="Enable Risk Concession (requires explanation and approver)" />
                <v-text-field
                  v-model="overrideApprover"
                  density="compact"
                  :disabled="!overrideEnabled"
                  label="Concession Approver"
                  variant="outlined"
                />
                <v-textarea
                  v-model="overrideReason"
                  density="compact"
                  :disabled="!overrideEnabled"
                  label="Concession Reason"
                  rows="2"
                  variant="outlined"
                />
                <v-btn class="qa-btn" variant="outlined" @click="saveOverride()">Save Concession</v-btn>
              </div>
            </v-card-text>
          </v-card>

          <v-card class="qa-subcard mt-4" variant="outlined">
            <v-card-title class="qa-subtitle">Approval Actions (mock)</v-card-title>
            <v-card-text>
              <v-alert v-if="!canSubmit" class="qa-warn" color="error" variant="tonal">
                Cannot submit for approval: Hard gate not passed.
                <div class="qa-warn-sub">{{ store.releaseGateReport.hardFail[0] || 'Please check gate items' }}</div>
              </v-alert>

              <div class="qa-approval">
                <v-btn class="qa-btn qa-btn-primary" :disabled="!canSubmit" variant="flat" data-testid="qa-release-submit" @click="submit()">
                  Submit for Approval
                </v-btn>
                <v-btn class="qa-btn" :disabled="!canApprove" variant="outlined" data-testid="qa-release-approve" @click="decide('Approved')">Approve</v-btn>
                <v-btn
                  class="qa-btn"
                  color="error"
                  :disabled="!canApprove"
                  variant="outlined"
                  data-testid="qa-release-reject"
                  @click="decide('Rejected')"
                >Reject</v-btn>
              </div>

              <v-textarea
                v-model="comment"
                density="compact"
                label="Approval Comment"
                rows="2"
                variant="outlined"
              />
            </v-card-text>
          </v-card>

          <v-card class="qa-subcard mt-4" variant="outlined">
            <v-card-title class="qa-subtitle">Approval Trail</v-card-title>
            <v-card-text>
              <QualityAuditTimeline :items="store.selectedRelease.trail || []" />
            </v-card-text>
          </v-card>
        </v-card-text>
        <v-card-text v-else>
          <QualityAuditEmptyState body="Please select a release application from the left." title="No Release Selected" />
        </v-card-text>
      </v-card>
    </QualityAuditSplitPane>
  </QualityAuditShell>
</template>

<script setup>
  import { computed, ref, watch } from 'vue'
  import QualityAuditEmptyState from '@/apps/quality-audit/components/QualityAuditEmptyState.vue'
  import QualityAuditShell from '@/apps/quality-audit/components/QualityAuditShell.vue'
  import QualityAuditSplitPane from '@/apps/quality-audit/components/QualityAuditSplitPane.vue'
  import QualityAuditStatusChip from '@/apps/quality-audit/components/QualityAuditStatusChip.vue'
  import QualityAuditTimeline from '@/apps/quality-audit/components/QualityAuditTimeline.vue'
  import { useQualityAuditStore } from '@/apps/quality-audit/stores/qualityAudit'

  const store = useQualityAuditStore()

  const overrideEnabled = ref(false)
  const overrideReason = ref('')
  const overrideApprover = ref('')
  const comment = ref('')

  watch(
    () => store.selectedReleaseId,
    () => {
      const rel = store.selectedRelease
      overrideEnabled.value = Boolean(rel?.override?.enabled)
      overrideReason.value = String(rel?.override?.reason || '')
      overrideApprover.value = String(rel?.override?.approver || '')
      comment.value = ''
    },
    { immediate: true },
  )

  const canSubmit = computed(() => store.releaseGateReport.hardFail.length === 0)

  const canApprove = computed(() => {
    const rel = store.selectedRelease
    if (!rel) return false
    if (rel.status !== 'Under Review') return false
    return store.releaseGateReport.hardFail.length === 0
  })

  function saveOverride () {
    const rel = store.selectedRelease
    if (!rel) return
    store.patchRelease(rel.id, {
      override: {
        enabled: Boolean(overrideEnabled.value),
        reason: String(overrideReason.value || ''),
        approver: String(overrideApprover.value || ''),
      },
    })
    store.pushReleaseTrail(rel.id, 'Updated Concession Settings', overrideEnabled.value ? 'Concession enabled' : 'Concession disabled')
  }

  function submit () {
    const rel = store.selectedRelease
    if (!rel) return
    saveOverride()
    store.submitRelease(rel.id)
  }

  function decide (result) {
    const rel = store.selectedRelease
    if (!rel) return
    store.decideRelease(rel.id, {
      result,
      decider: 'Quality Manager',
      comment: comment.value,
    })
    comment.value = ''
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

.qa-subcard {
  border-radius: 18px;
  border-color: rgba(12, 67, 130, 0.14);
  background: rgba(245, 250, 255, 0.9);
}

.qa-subtitle {
  font-weight: 850;
  letter-spacing: -0.02em;
}

.qa-ic {
  color: rgba(10, 108, 255, 0.8);
}

.qa-list-title {
  font-weight: 750;
}

.qa-list-sub {
  color: rgba(10, 31, 55, 0.62);
}

.qa-gate {
  border-radius: 16px;
}

.qa-gate-sub {
  margin-top: 6px;
  color: rgba(10, 31, 55, 0.68);
}

.qa-top {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.qa-top-row {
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
  font-weight: 800;
  color: rgba(10, 31, 55, 0.92);
}

.qa-override {
  display: grid;
  gap: 10px;
}

.qa-approval {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.qa-btn {
  border-radius: 12px;
}

.qa-btn-primary {
  background: linear-gradient(135deg, rgba(10, 108, 255, 0.94), rgba(0, 179, 255, 0.92));
  color: #fff;
}

.qa-warn {
  border-radius: 16px;
  margin-bottom: 10px;
}

.qa-warn-sub {
  margin-top: 6px;
  color: rgba(10, 31, 55, 0.72);
}

@media (max-width: 1100px) {
  .qa-top {
    grid-template-columns: 1fr;
  }
}
</style>
