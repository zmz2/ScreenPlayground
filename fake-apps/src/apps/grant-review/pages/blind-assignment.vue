<template>
  <GrantReviewShell>
    <div class="gr-page" data-testid="grant-review-blind-assignment">
      <header class="gr-head">
        <div>
          <p class="gr-kicker">Blind Review Assignment</p>
          <h2 class="gr-h2">Expert Recommendation and Assignment</h2>
          <p class="gr-lede">Provides recommendation list based on field and keyword matching, supports assigning roles and deadlines, and gives warnings for avoidance risks.</p>
        </div>
        <div class="gr-head-actions">
          <v-btn class="gr-btn" variant="outlined" data-testid="gr-blind-auto-suggest" @click="runAutoSuggest">Auto Suggest</v-btn>
          <v-btn class="gr-btn" variant="outlined" @click="router.push('/apps/grant-review/scoring')">Go to Scoring</v-btn>
          <v-btn class="gr-btn gr-btn-primary" variant="flat" @click="router.push('/apps/grant-review')">Back to Overview</v-btn>
        </div>
      </header>

      <section class="gr-grid">
        <v-card class="gr-card" variant="outlined">
          <v-card-title class="gr-card-title">
            Accepted Submissions
            <v-spacer />
            <GrantReviewStatusChip :value="`${store.acceptedSubmissions.length}`" />
          </v-card-title>
          <v-card-text>
            <div class="gr-list">
              <button
                v-for="sub in store.acceptedSubmissions"
                :key="sub.id"
                class="gr-item"
                :class="{ active: sub.id === store.selectedSubmissionId }"
                :data-testid="`gr-blind-submission-${sub.id}`"
                type="button"
                @click="store.selectSubmission(sub.id)"
              >
                <div class="gr-item-main">
                  <p class="gr-mono gr-item-code">{{ sub.code }}</p>
                  <strong class="gr-item-title">{{ sub.title }}</strong>
                  <p class="gr-item-sub">{{ sub.applicant }} · {{ sub.institution }}</p>
                </div>
                <div class="gr-item-meta">
                  <GrantReviewStatusChip :value="`${(assignmentBySub[sub.id] || []).length}/2`" />
                </div>
              </button>
              <GrantReviewEmptyState
                v-if="store.acceptedSubmissions.length === 0"
                body="Please first mark items as accepted in submission acceptance."
                title="No assignable items yet"
              />
            </div>
          </v-card-text>
        </v-card>

        <div class="gr-right">
          <v-card class="gr-card" variant="outlined">
            <v-card-title class="gr-card-title">
              Current Project
              <v-spacer />
              <GrantReviewStatusChip :value="store.selectedSubmission?.field || ''" />
            </v-card-title>
            <v-card-text v-if="store.selectedSubmission" class="gr-current">
              <div class="gr-current-head">
                <div class="gr-current-main">
                  <p class="gr-mono gr-current-code">{{ store.selectedSubmission.code }}</p>
                  <h3 class="gr-h3">{{ store.selectedSubmission.title }}</h3>
                  <p class="gr-current-sub">
                    {{ store.selectedSubmission.applicant }} · {{ store.selectedSubmission.institution }}
                  </p>
                </div>
                <div class="gr-current-kpis">
                  <div class="gr-mini">
                    <p class="gr-mini-label">Assigned</p>
                    <p class="gr-mini-value">{{ (assignmentBySub[store.selectedSubmission.id] || []).length }} people</p>
                  </div>
                  <div class="gr-mini">
                    <p class="gr-mini-label">Avoidance Warning</p>
                    <p class="gr-mini-value">{{ conflictCount }} records</p>
                  </div>
                </div>
              </div>

              <div class="gr-block">
                <p class="gr-block-title">Current Assignments</p>
                <div class="gr-assignments">
                  <div
                    v-for="a in (assignmentBySub[store.selectedSubmission.id] || [])"
                    :key="a.id"
                    class="gr-assignment"
                  >
                    <div class="gr-assignment-main">
                      <strong class="gr-assignment-name">{{ expertById[a.expertId]?.name || a.expertId }}</strong>
                      <p class="gr-assignment-sub">
                        {{ expertById[a.expertId]?.title || '-' }} · {{ expertById[a.expertId]?.institution || '-' }}
                      </p>
                    </div>
                    <div class="gr-assignment-meta">
                      <v-select
                        class="gr-mini-field"
                        density="compact"
                        hide-details
                        :items="roleOptions"
                        label="Role"
                        :model-value="a.role"
                        variant="outlined"
                        @update:model-value="v => store.updateAssignmentMeta({ id: a.id, role: v })"
                      />
                      <v-text-field
                        class="gr-mini-field"
                        density="compact"
                        hide-details
                        label="Due"
                        :model-value="toDateValue(a.due)"
                        type="date"
                        variant="outlined"
                        @update:model-value="v => store.updateAssignmentMeta({ id: a.id, due: v })"
                      />
                      <v-btn class="gr-danger" size="small" variant="text" :data-testid="`gr-blind-remove-${a.expertId}`" @click="store.removeAssignment({ submissionId: a.submissionId, expertId: a.expertId })">
                        Remove
                      </v-btn>
                    </div>
                  </div>
                  <GrantReviewEmptyState
                    v-if="(assignmentBySub[store.selectedSubmission.id] || []).length === 0"
                    body="You can select experts from the recommendation list below, recommend assigning at least 2 reviewers."
                    title="No experts assigned yet"
                  />
                </div>
              </div>
            </v-card-text>
            <v-card-text v-else>
              <GrantReviewEmptyState body="Please select an accepted submission from the list on the left." title="No project selected" />
            </v-card-text>
          </v-card>

          <v-card class="gr-card mt-4" variant="outlined">
            <v-card-title class="gr-card-title">
              Expert Recommendations
              <v-spacer />
              <v-chip class="gr-hint" label size="small" variant="tonal">Based on field and keyword matching</v-chip>
            </v-card-title>
            <v-card-text>
              <div v-if="store.selectedSubmission" class="gr-reco">
                <div v-if="recommendations.length > 0" class="gr-reco-list">
                  <article v-for="rec in recommendations" :key="rec.expertId" class="gr-reco-item">
                    <div class="gr-reco-main">
                      <strong class="gr-reco-name">{{ rec.name }}</strong>
                      <p class="gr-reco-sub">{{ rec.title }} · {{ rec.institution }}</p>
                      <div class="gr-reco-tags">
                        <v-chip class="gr-tag" label size="x-small" variant="tonal">
                          Match {{ Math.round(rec.matchScore * 100) }}%
                        </v-chip>
                        <v-chip
                          v-for="reason in rec.reasons.slice(0, 2)"
                          :key="reason"
                          class="gr-tag"
                          label
                          size="x-small"
                          variant="tonal"
                        >
                          {{ reason }}
                        </v-chip>
                        <v-chip
                          v-if="rec.hasPotentialConflict"
                          class="gr-tag gr-tag-warn"
                          label
                          size="x-small"
                          variant="tonal"
                        >
                          Avoidance Check
                        </v-chip>
                      </div>
                    </div>
                    <div class="gr-reco-actions">
                      <v-btn
                        :disabled="rec.heavyLoad"
                        size="small"
                        variant="outlined"
                        :data-testid="`gr-blind-assign-${rec.expertId}`"
                        @click="assignFromReco(rec.expertId)"
                      >
                        Assign
                      </v-btn>
                      <v-btn size="small" variant="text" :data-testid="`gr-blind-view-expert-${rec.expertId}`" @click="store.selectExpert(rec.expertId)">View</v-btn>
                    </div>
                  </article>
                </div>
                <GrantReviewEmptyState v-else body="Insufficient keywords or expert pool is empty." title="No recommendations" />
              </div>
              <GrantReviewEmptyState v-else body="Please select a project first." title="No recommendations" />
            </v-card-text>
          </v-card>

          <v-card class="gr-card mt-4" variant="outlined">
            <v-card-title class="gr-card-title">Expert Pool</v-card-title>
            <v-card-text>
              <div class="gr-experts">
                <button
                  v-for="expert in store.experts"
                  :key="expert.id"
                  class="gr-expert"
                  :class="{ active: expert.id === store.selectedExpertId }"
                  :data-testid="`gr-blind-expert-${expert.id}`"
                  type="button"
                  @click="store.selectExpert(expert.id)"
                >
                  <div class="gr-expert-main">
                    <strong class="gr-expert-name">{{ expert.name }}</strong>
                    <p class="gr-expert-sub">{{ expert.title }} · {{ expert.institution }}</p>
                    <p class="gr-expert-meta">Load: {{ expert.currentLoad }}/{{ expert.maxLoad }} · Fields: {{ (expert.fields || []).join(' / ') }}</p>
                  </div>
                  <GrantReviewStatusChip :value="expert.currentLoad >= expert.maxLoad ? 'Load Full' : 'Available'" />
                </button>
                <GrantReviewEmptyState v-if="store.experts.length === 0" body="Expert pool is empty for current batch." title="No expert data" />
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
  import { recommendExpertsForSubmission } from '@/apps/grant-review/data/grantReviewMock'
  import { useGrantReviewStore } from '@/apps/grant-review/stores/grantReview'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const store = useGrantReviewStore()

  const roleOptions = ['Primary', 'Secondary', 'Alternate']

  const expertById = computed(() => store.expertById)
  const assignmentBySub = computed(() => store.assignmentBySubmissionId)

  const conflictCount = computed(() => {
    const subId = store.selectedSubmission?.id
    if (!subId) return 0
    return (store.avoidanceRecords || []).filter(r => r.submissionId === subId && r.status === 'Pending').length
  })

  const recommendations = computed(() => {
    const sub = store.selectedSubmission
    if (!sub) return []
    return recommendExpertsForSubmission(sub, store.experts, assignmentBySub.value[sub.id] || [])
  })

  function assignFromReco (expertId) {
    const sub = store.selectedSubmission
    if (!sub) {
      eventBus.emit('apps:grant-review:toast', { message: 'Please select a project first', type: 'error' })
      return
    }
    store.addAssignment({
      submissionId: sub.id,
      expertId,
      role: (assignmentBySub.value[sub.id] || []).length === 0 ? 'Primary' : 'Secondary',
      due: '',
    })
  }

  function toDateValue (due) {
    // Accepts either "YYYY-MM-DD" or a full stamp and extracts date.
    const str = String(due || '').trim()
    if (!str) return ''
    const iso = str.slice(0, 10)
    if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso
    return ''
  }

  function runAutoSuggest () {
    const accepted = store.acceptedSubmissions || []
    for (const sub of accepted) {
      const current = assignmentBySub.value[sub.id] || []
      const need = Math.max(0, 2 - current.length)
      if (need <= 0) continue

      const candidates = recommendExpertsForSubmission(sub, store.experts, current)
      const safeFirst = candidates.filter(c => !c.heavyLoad && !c.hasPotentialConflict && c.matchScore >= 0.18)
      const fallback = candidates.filter(c => !c.heavyLoad).slice(0, 4)
      const picks = [...safeFirst, ...fallback].slice(0, need)

      for (const pick of picks) {
        store.addAssignment({
          submissionId: sub.id,
          expertId: pick.expertId,
          role: (assignmentBySub.value[sub.id] || []).length === 0 ? 'Primary' : 'Secondary',
          due: '',
        })
      }
    }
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
  grid-template-columns: minmax(0, 0.85fr) minmax(0, 1.15fr);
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

.gr-list {
  display: grid;
  gap: 10px;
}

.gr-item {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
  padding: 12px 12px;
  border-radius: 16px;
  border: 1px solid rgba(17, 43, 86, 0.10);
  background: rgba(255, 255, 255, 0.70);
  cursor: pointer;
  text-align: left;
  transition: box-shadow 0.2s ease, transform 0.2s ease, border-color 0.2s ease;
}

.gr-item:hover {
  border-color: rgba(190, 154, 82, 0.34);
  box-shadow: 0 4px 12px rgba(17, 43, 86, 0.08);
  transform: translateY(-1px);
}

.gr-item:focus-visible {
  outline: 2px solid rgba(190, 154, 82, 0.6);
  outline-offset: 2px;
}

.gr-item.active {
  border-color: rgba(190, 154, 82, 0.72);
  background: rgba(255, 251, 239, 0.82);
  box-shadow: 0 0 0 3px rgba(190, 154, 82, 0.18);
}

.gr-item-code {
  margin: 0;
  color: rgba(17, 43, 86, 0.72);
}

.gr-item-title {
  display: block;
  margin-top: 6px;
  color: rgba(11, 27, 58, 0.92);
  line-height: 1.35;
}

.gr-item-sub {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.62);
}

.gr-right {
  min-width: 0;
}

.gr-current {
  display: grid;
  gap: 12px;
}

.gr-current-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 220px;
  gap: 12px;
  padding: 12px 12px;
  border-radius: 16px;
  border: 1px solid rgba(17, 43, 86, 0.10);
  background: rgba(255, 255, 255, 0.70);
}

.gr-current-code {
  margin: 0;
  color: rgba(17, 43, 86, 0.72);
}

.gr-h3 {
  margin: 6px 0 0;
  font-size: 1.06rem;
  line-height: 1.35;
  font-family: ui-serif, Georgia, "Times New Roman", serif;
  color: rgba(11, 27, 58, 0.92);
}

.gr-current-sub {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.64);
}

.gr-current-kpis {
  display: grid;
  gap: 10px;
  align-content: start;
}

.gr-mini {
  padding: 10px 10px;
  border-radius: 16px;
  border: 1px solid rgba(190, 154, 82, 0.22);
  background: rgba(255, 255, 255, 0.70);
}

.gr-mini-label {
  margin: 0;
  font-size: 0.74rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(17, 43, 86, 0.66);
}

.gr-mini-value {
  margin: 6px 0 0;
  font-weight: 760;
  color: rgba(11, 27, 58, 0.86);
}

.gr-block {
  padding: 12px 12px;
  border-radius: 16px;
  border: 1px solid rgba(17, 43, 86, 0.10);
  background: rgba(255, 255, 255, 0.70);
}

.gr-block-title {
  margin: 0;
  font-size: 0.75rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: rgba(17, 43, 86, 0.70);
}

.gr-assignments {
  margin-top: 10px;
  display: grid;
  gap: 10px;
}

.gr-assignment {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 320px);
  gap: 10px;
  padding: 12px 12px;
  border-radius: 16px;
  border: 1px solid rgba(190, 154, 82, 0.18);
  background: rgba(255, 255, 255, 0.76);
}

.gr-assignment-name {
  display: block;
  color: rgba(11, 27, 58, 0.90);
}

.gr-assignment-sub {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.62);
}

.gr-assignment-meta {
  display: flex;
  gap: 10px;
  align-items: flex-end;
  justify-content: flex-end;
  flex-wrap: wrap;
}

.gr-mini-field {
  min-width: 140px;
}

.gr-mini-field :deep(.v-field) {
  border-radius: 14px;
  border-color: rgba(190, 154, 82, 0.34);
  background: rgba(255, 255, 255, 0.86);
}

.gr-danger {
  color: rgba(155, 52, 52, 0.92);
}

.gr-hint {
  border: 1px solid rgba(190, 154, 82, 0.22);
  background: rgba(255, 255, 255, 0.72);
  color: rgba(10, 24, 56, 0.72);
}

.gr-reco-list {
  display: grid;
  gap: 10px;
}

.gr-reco-item {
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

.gr-reco-item:hover {
  border-color: rgba(190, 154, 82, 0.34);
  box-shadow: 0 4px 12px rgba(17, 43, 86, 0.08);
  transform: translateY(-1px);
}

.gr-reco-item:focus-within {
  border-color: rgba(190, 154, 82, 0.5);
}

.gr-reco-name {
  display: block;
  color: rgba(11, 27, 58, 0.92);
}

.gr-reco-sub {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.62);
}

.gr-reco-tags {
  margin-top: 8px;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.gr-tag {
  border: 1px solid rgba(190, 154, 82, 0.22);
  color: rgba(11, 27, 58, 0.76);
}

.gr-tag-warn {
  border-color: rgba(190, 154, 82, 0.46);
  background: rgba(255, 251, 239, 0.82);
}

.gr-reco-actions {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.gr-experts {
  display: grid;
  gap: 10px;
}

.gr-expert {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
  padding: 12px 12px;
  border-radius: 16px;
  border: 1px solid rgba(17, 43, 86, 0.10);
  background: rgba(255, 255, 255, 0.70);
  cursor: pointer;
  text-align: left;
  transition: box-shadow 0.2s ease, transform 0.2s ease, border-color 0.2s ease;
}

.gr-expert:hover {
  border-color: rgba(190, 154, 82, 0.34);
  box-shadow: 0 4px 12px rgba(17, 43, 86, 0.08);
  transform: translateY(-1px);
}

.gr-expert:focus-visible {
  outline: 2px solid rgba(190, 154, 82, 0.6);
  outline-offset: 2px;
}

.gr-expert.active {
  border-color: rgba(190, 154, 82, 0.72);
  background: rgba(255, 251, 239, 0.82);
  box-shadow: 0 0 0 3px rgba(190, 154, 82, 0.18);
}

.gr-expert-name {
  display: block;
  color: rgba(11, 27, 58, 0.92);
}

.gr-expert-sub {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.62);
}

.gr-expert-meta {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.56);
  line-height: 1.5;
}

.gr-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}

@media (max-width: 1100px) {
  .gr-grid {
    grid-template-columns: 1fr;
  }

  .gr-current-head {
    grid-template-columns: 1fr;
  }

  .gr-assignment {
    grid-template-columns: 1fr;
  }
}
</style>
