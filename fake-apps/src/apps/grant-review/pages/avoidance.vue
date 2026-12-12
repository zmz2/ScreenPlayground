<template>
  <GrantReviewShell>
    <div class="gr-page" data-testid="grant-review-avoidance">
      <header class="gr-head">
        <div>
          <p class="gr-kicker">Avoidance Handling</p>
          <h2 class="gr-h2">Conflict Declaration and Assignment Adjustment</h2>
          <p class="gr-lede">Review potential conflict-of-interest review relationships. After confirming avoidance, automatically remove assignments and prompt for reassignment.</p>
        </div>
        <div class="gr-head-actions">
          <v-btn class="gr-btn" variant="outlined" @click="router.push('/apps/grant-review/blind-assignment')">Back to Assignment</v-btn>
          <v-btn class="gr-btn" variant="outlined" @click="router.push('/apps/grant-review/scoring')">Back to Scoring</v-btn>
          <v-btn class="gr-btn gr-btn-primary" variant="flat" @click="router.push('/apps/grant-review')">Back to Overview</v-btn>
        </div>
      </header>

      <section class="gr-grid">
        <v-card class="gr-card" variant="outlined">
          <v-card-title class="gr-card-title">
            Avoidance Records
            <v-spacer />
            <GrantReviewStatusChip :value="`${openCount} Pending`" />
          </v-card-title>
          <v-card-text>
            <div class="gr-table-wrap">
              <v-table class="gr-table" density="compact">
                <thead>
                  <tr>
                    <th class="text-left">Project</th>
                    <th class="text-left">Expert</th>
                    <th class="text-left">Type</th>
                    <th class="text-left">Reason</th>
                    <th class="text-left">Status</th>
                    <th class="text-left">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-for="row in store.avoidanceRecords" :key="row.id">
                    <td>
                      <div class="gr-cell">
                        <strong class="gr-cell-title">{{ submissionById[row.submissionId]?.code || row.submissionId }}</strong>
                        <p class="gr-cell-sub">{{ submissionById[row.submissionId]?.title || '-' }}</p>
                      </div>
                    </td>
                    <td>
                      <div class="gr-cell">
                        <strong class="gr-cell-title">{{ expertById[row.expertId]?.name || row.expertId }}</strong>
                        <p class="gr-cell-sub">{{ expertById[row.expertId]?.institution || '-' }}</p>
                      </div>
                    </td>
                    <td>{{ row.type }}</td>
                    <td class="gr-reason">{{ row.reason }}</td>
                    <td>
                      <GrantReviewStatusChip :value="row.status" />
                    </td>
                    <td>
                      <div class="gr-actions">
                        <v-btn
                          :disabled="row.status !== 'Pending' || loadingRows.has(row.id)"
                          :loading="loadingRows.has(row.id + '_confirm')"
                          size="small"
                          variant="outlined"
                          :data-testid="`gr-avoidance-confirm-${row.id}`"
                          @click="resolve(row.id, 'Confirm Avoidance')"
                        >
                          Confirm Avoidance
                        </v-btn>
                        <v-btn
                          class="gr-danger"
                          :disabled="row.status !== 'Pending' || loadingRows.has(row.id)"
                          :loading="loadingRows.has(row.id + '_reject')"
                          size="small"
                          variant="text"
                          :data-testid="`gr-avoidance-reject-${row.id}`"
                          @click="resolve(row.id, 'Reject')"
                        >
                          Reject
                        </v-btn>
                      </div>
                    </td>
                  </tr>
                  <tr v-if="store.avoidanceRecords.length === 0">
                    <td colspan="6">
                      <GrantReviewEmptyState body="No avoidance declarations received for the current batch, and no automatic alerts triggered." title="No Avoidance Records" />
                    </td>
                  </tr>
                </tbody>
              </v-table>
            </div>
          </v-card-text>
        </v-card>

        <div class="gr-right">
          <v-card class="gr-card" variant="outlined">
            <v-card-title class="gr-card-title">
              Automatic Conflict Scan
              <v-spacer />
              <v-chip class="gr-hint" label size="small" variant="tonal">Same Institution / Blacklist</v-chip>
            </v-card-title>
            <v-card-text>
              <div class="gr-scan">
                <article v-for="item in scanRows" :key="item.key" class="gr-scan-item">
                  <div class="gr-scan-main">
                    <strong class="gr-scan-title">{{ item.subCode }} · {{ item.expertName }}</strong>
                    <p class="gr-scan-sub">{{ item.subTitle }}</p>
                    <div class="gr-scan-tags">
                      <v-chip
                        v-for="tag in item.tags"
                        :key="tag"
                        class="gr-tag"
                        label
                        size="x-small"
                        variant="tonal"
                      >
                        {{ tag }}
                      </v-chip>
                    </div>
                  </div>
                  <div class="gr-scan-actions">
                    <v-btn size="small" variant="outlined" :data-testid="`gr-avoidance-create-${item.submissionId}-${item.expertId}`" @click="createFromScan(item)">Create Avoidance</v-btn>
                    <v-btn size="small" variant="text" @click="jump(item.submissionId)">View Assignment</v-btn>
                  </div>
                </article>
                <GrantReviewEmptyState
                  v-if="scanRows.length === 0"
                  body="Current assignments did not trigger same institution or blacklist alerts. Manual review of cooperation/relative/student-teacher relationships is still recommended."
                  title="No Risks Found in Scan"
                />
              </div>
            </v-card-text>
          </v-card>

          <v-card class="gr-card mt-4" variant="outlined">
            <v-card-title class="gr-card-title">Handling Guidelines</v-card-title>
            <v-card-text>
              <div class="gr-tips">
                <div class="gr-tip">
                  <strong>Confirm Avoidance</strong>
                  <p>Will remove the expert-project assignment and recommend filling the 2-person requirement in blind assignment.</p>
                </div>
                <div class="gr-tip">
                  <strong>Reject</strong>
                  <p>Keep the assignment but leave a record for traceability during the objection phase.</p>
                </div>
                <div class="gr-tip">
                  <strong>Record Priority</strong>
                  <p>Complete avoidance handling before panel review to avoid untraceable adjustments after score locking.</p>
                </div>
              </div>
            </v-card-text>
          </v-card>
        </div>
      </section>
    </div>
  </GrantReviewShell>
</template>

<script setup>
  import { computed } from 'vue'
  import { useRouter } from 'vue-router'
  import GrantReviewEmptyState from '@/apps/grant-review/components/GrantReviewEmptyState.vue'
  import GrantReviewShell from '@/apps/grant-review/components/GrantReviewShell.vue'
  import GrantReviewStatusChip from '@/apps/grant-review/components/GrantReviewStatusChip.vue'
  import { useGrantReviewStore } from '@/apps/grant-review/stores/grantReview'

  const router = useRouter()
  const store = useGrantReviewStore()

  const loadingRows = ref(new Set())

  const expertById = computed(() => store.expertById)
  const submissionById = computed(() => store.submissionById)

  const openCount = computed(() => store.avoidanceRecords.filter(r => r.status === 'Pending').length)

  const scanRows = computed(() => {
    const rows = []
    for (const a of store.assignments) {
      const sub = submissionById.value[a.submissionId]
      const expert = expertById.value[a.expertId]
      if (!sub || !expert) continue

      const tags = []
      const sameInst = String(sub.institution || '') && String(expert.institution || '') === String(sub.institution || '')
      const blacklisted = (expert.blacklist || []).includes(String(sub.applicant || ''))
      if (sameInst) tags.push('Same Institution')
      if (blacklisted) tags.push('Blacklist/Related')
      if (tags.length === 0) continue

      const existing = store.avoidanceRecords.some(r => r.submissionId === sub.id && r.expertId === expert.id)
      if (existing) continue

      rows.push({
        key: `${sub.id}-${expert.id}`,
        submissionId: sub.id,
        expertId: expert.id,
        subCode: sub.code,
        subTitle: sub.title,
        expertName: expert.name,
        tags,
        type: blacklisted ? 'Related Check' : 'Same Institution Avoidance Check',
        reason: blacklisted ? 'Expert blacklist includes applicant or related person' : 'Expert and applicant are from the same institution, need to check avoidance rules',
      })
    }
    return rows.slice(0, 12)
  })

  function resolve (id, decision) {
    const key = decision === 'Confirm Avoidance' ? id + '_confirm' : id + '_reject'
    loadingRows.value.add(key)
    setTimeout(() => {
      store.resolveAvoidance({ id, decision: decision === 'Confirm Avoidance' ? 'Confirm Avoidance' : 'Reject' })
      loadingRows.value.delete(key)
    }, 600)
  }

  function createFromScan (item) {
    store.createAvoidance({
      submissionId: item.submissionId,
      expertId: item.expertId,
      type: item.type,
      reason: item.reason,
    })
  }

  function jump (submissionId) {
    store.selectSubmission(submissionId)
    router.push('/apps/grant-review/blind-assignment')
  }
</script>

<style scoped>
.gr-page {
  display: grid;
  gap: 16px;
}

.gr-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  padding: 16px 16px 14px;
  border: 1px solid rgba(190, 154, 82, 0.22);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.78);
}

.gr-kicker {
  margin: 0;
  font-size: 0.72rem;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: rgba(17, 43, 86, 0.74);
}

.gr-h2 {
  margin: 6px 0 0;
  font-size: 1.34rem;
  letter-spacing: -0.02em;
  font-family: ui-serif, Georgia, "Times New Roman", serif;
  color: rgba(11, 27, 58, 0.94);
}

.gr-lede {
  margin: 8px 0 0;
  color: rgba(10, 24, 56, 0.66);
  line-height: 1.55;
}

.gr-head-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.gr-btn {
  border-radius: 12px;
  min-height: 44px;
}

.gr-btn:focus-visible {
  outline: 2px solid rgba(190, 154, 82, 0.6);
  outline-offset: 2px;
}

.gr-btn-primary {
  background: linear-gradient(180deg, rgba(11, 27, 58, 0.96), rgba(17, 43, 86, 0.96));
  color: rgba(255, 255, 255, 0.96);
  border: 1px solid rgba(190, 154, 82, 0.42);
  box-shadow: 0 2px 8px rgba(11, 27, 58, 0.18);
}

.gr-btn-primary:hover {
  box-shadow: 0 4px 16px rgba(11, 27, 58, 0.22);
  transform: translateY(-1px);
}

.gr-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
  gap: 12px;
  align-items: start;
}

.gr-card {
  border-radius: 18px;
  border: 1px solid rgba(190, 154, 82, 0.22);
  background: rgba(255, 255, 255, 0.82);
  transition: box-shadow 0.25s ease, transform 0.25s ease;
}

.gr-card:hover {
  box-shadow: 0 8px 28px rgba(17, 43, 86, 0.12);
  transform: translateY(-2px);
}

.gr-card-title {
  font-weight: 760;
  color: rgba(11, 27, 58, 0.92);
}

.gr-table-wrap {
  border: 1px solid rgba(17, 43, 86, 0.10);
  border-radius: 16px;
  overflow: hidden;
  background: rgba(255, 255, 255, 0.72);
}

.gr-table :deep(th) {
  font-size: 0.78rem;
  color: rgba(17, 43, 86, 0.68);
  letter-spacing: 0.12em;
  text-transform: uppercase;
  background: rgba(245, 247, 255, 0.86);
}

.gr-cell-title {
  display: block;
  color: rgba(11, 27, 58, 0.92);
}

.gr-cell-sub {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.60);
  line-height: 1.45;
  max-width: 360px;
}

.gr-reason {
  color: rgba(10, 24, 56, 0.66);
  line-height: 1.5;
  max-width: 360px;
}

.gr-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.gr-danger {
  color: rgba(155, 52, 52, 0.92);
}

.gr-right {
  min-width: 0;
}

.gr-hint {
  border: 1px solid rgba(190, 154, 82, 0.22);
  background: rgba(255, 255, 255, 0.72);
  color: rgba(10, 24, 56, 0.72);
}

.gr-scan {
  display: grid;
  gap: 10px;
}

.gr-scan-item {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
  padding: 12px 12px;
  border-radius: 16px;
  border: 1px solid rgba(17, 43, 86, 0.10);
  background: rgba(255, 255, 255, 0.72);
  transition: box-shadow 0.2s ease, transform 0.2s ease, border-color 0.2s ease;
}

.gr-scan-item:hover {
  border-color: rgba(190, 154, 82, 0.34);
  box-shadow: 0 4px 12px rgba(17, 43, 86, 0.08);
  transform: translateY(-1px);
}

.gr-scan-title {
  display: block;
  color: rgba(11, 27, 58, 0.92);
}

.gr-scan-sub {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.62);
  line-height: 1.45;
}

.gr-scan-tags {
  margin-top: 8px;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.gr-tag {
  border: 1px solid rgba(190, 154, 82, 0.22);
  color: rgba(11, 27, 58, 0.76);
}

.gr-scan-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.gr-tips {
  display: grid;
  gap: 10px;
}

.gr-tip {
  padding: 12px 12px;
  border-radius: 16px;
  border: 1px solid rgba(17, 43, 86, 0.10);
  background: rgba(255, 255, 255, 0.70);
  transition: box-shadow 0.2s ease, transform 0.2s ease;
}

.gr-tip:hover {
  box-shadow: 0 4px 12px rgba(17, 43, 86, 0.08);
  transform: translateY(-1px);
}

.gr-tip strong {
  color: rgba(11, 27, 58, 0.92);
}

.gr-tip p {
  margin: 8px 0 0;
  color: rgba(10, 24, 56, 0.64);
  line-height: 1.55;
}

@media (max-width: 1100px) {
  .gr-grid {
    grid-template-columns: 1fr;
  }
}
</style>
