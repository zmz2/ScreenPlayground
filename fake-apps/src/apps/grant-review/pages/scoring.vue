<template>
  <GrantReviewShell>
    <div class="gr-page" data-testid="grant-review-scoring">
      <header class="gr-head">
        <div>
          <p class="gr-kicker">Round Scoring</p>
          <h2 class="gr-h2">Initial Review · Re-review · Final Review and Summary</h2>
          <p class="gr-lede">Scoring dimensions are fixed and locked by round submission. Summary page calculates final scores by weight and generates ranking.</p>
        </div>
        <div class="gr-head-actions">
          <v-btn class="gr-btn" variant="outlined" @click="router.push('/apps/grant-review/avoidance')">Avoidance Handling</v-btn>
          <v-btn class="gr-btn" variant="outlined" @click="router.push('/apps/grant-review/announcement')">Announcement</v-btn>
          <v-btn class="gr-btn gr-btn-primary" variant="flat" @click="router.push('/apps/grant-review')">Back to Overview</v-btn>
        </div>
      </header>

      <v-card class="gr-card" variant="outlined">
        <v-card-title class="gr-card-title">
          Round and Target
          <v-spacer />
          <GrantReviewStatusChip :value="roundBucket?.submitted ? 'Submitted' : 'Drafting'" />
        </v-card-title>
        <v-card-text class="gr-controls">
          <v-select
            class="gr-field"
            data-testid="gr-scoring-round-select"
            density="compact"
            hide-details
            :items="roundOptions"
            label="Round"
            :model-value="activeRound"
            variant="outlined"
            @update:model-value="onRoundChange"
          />

          <v-select
            class="gr-field"
            data-testid="gr-scoring-submission-select"
            density="compact"
            hide-details
            :items="submissionOptions"
            label="Project"
            :model-value="store.selectedSubmissionId"
            variant="outlined"
            @update:model-value="store.selectSubmission"
          />

          <v-select
            class="gr-field"
            data-testid="gr-scoring-expert-select"
            density="compact"
            :disabled="assignedExpertOptions.length === 0"
            hide-details
            :items="assignedExpertOptions"
            label="Expert"
            :model-value="store.selectedExpertId"
            variant="outlined"
            @update:model-value="store.selectExpert"
          />

          <div class="gr-ctrl-actions">
            <v-btn
              class="gr-btn"
              :disabled="roundBucket?.submitted || saveLoading"
              :loading="saveLoading"
              variant="outlined"
              data-testid="gr-scoring-save"
              @click="saveScore"
            >
              Save Score
            </v-btn>
            <v-btn
              class="gr-btn gr-btn-primary"
              :disabled="roundBucket?.submitted || submitLoading"
              :loading="submitLoading"
              variant="flat"
              data-testid="gr-scoring-submit"
              @click="submitRound"
            >
              Submit Round
            </v-btn>
          </div>
        </v-card-text>
      </v-card>

      <v-card class="gr-card" variant="outlined">
        <v-card-title class="gr-card-title">
          Scoring Panel
          <v-spacer />
          <v-chip class="gr-hint" label size="small" variant="tonal">Total Score {{ totalScore }}</v-chip>
        </v-card-title>
        <v-card-text>
          <div class="gr-grid">
            <div class="gr-form">
              <div class="gr-form-head">
                <div>
                  <p class="gr-mono gr-form-code">{{ store.selectedSubmission?.code || '-' }}</p>
                  <h3 class="gr-h3">{{ store.selectedSubmission?.title || 'No Project Selected' }}</h3>
                  <p class="gr-form-sub">
                    {{ store.selectedSubmission?.applicant || '-' }} · {{ store.selectedSubmission?.institution || '-' }} · {{ store.selectedSubmission?.field || '-' }}
                  </p>
                </div>
                <div class="gr-form-meta">
                  <GrantReviewStatusChip :value="activeRound" />
                  <GrantReviewStatusChip :value="roundBucket?.submitted ? 'Submitted' : 'Editable'" />
                </div>
              </div>

              <div v-if="assignedExpertOptions.length === 0" class="gr-note">
                <GrantReviewEmptyState
                  body="This project has no blind review assignment records, cannot enter scores. Please complete at least 1 expert assignment on the blind assignment page first."
                  title="No Expert Assigned Yet"
                />
              </div>

              <div v-else class="gr-sliders">
                <div class="gr-slider" data-testid="gr-scoring-slider-innovation">
                  <div class="gr-slider-head">
                    <strong>Academic Innovation</strong>
                    <span class="gr-slider-val">{{ rubric.innovation }}</span>
                  </div>
                  <v-slider
                    v-model="rubric.innovation"
                    color="blue"
                    :disabled="roundBucket?.submitted"
                    max="100"
                    step="1"
                  />
                  <p class="gr-slider-note">Focus on originality and theoretical contribution, avoid "model-stacking" descriptions.</p>
                </div>

                <div class="gr-slider" data-testid="gr-scoring-slider-feasibility">
                  <div class="gr-slider-head">
                    <strong>Feasibility</strong>
                    <span class="gr-slider-val">{{ rubric.feasibility }}</span>
                  </div>
                  <v-slider
                    v-model="rubric.feasibility"
                    color="blue"
                    :disabled="roundBucket?.submitted"
                    max="100"
                    step="1"
                  />
                  <p class="gr-slider-note">Focus on clarity of approach, data/equipment conditions and risk contingency plans.</p>
                </div>

                <div class="gr-slider" data-testid="gr-scoring-slider-team">
                  <div class="gr-slider-head">
                    <strong>Team Foundation</strong>
                    <span class="gr-slider-val">{{ rubric.team }}</span>
                  </div>
                  <v-slider
                    v-model="rubric.team"
                    color="blue"
                    :disabled="roundBucket?.submitted"
                    max="100"
                    step="1"
                  />
                  <p class="gr-slider-note">Focus on prior achievements and task allocation, avoid "promise-type" stacking.</p>
                </div>

                <div class="gr-slider" data-testid="gr-scoring-slider-budget">
                  <div class="gr-slider-head">
                    <strong>Budget Reasonableness</strong>
                    <span class="gr-slider-val">{{ rubric.budget }}</span>
                  </div>
                  <v-slider
                    v-model="rubric.budget"
                    color="blue"
                    :disabled="roundBucket?.submitted"
                    max="100"
                    step="1"
                  />
                  <p class="gr-slider-note">Focus on budget structure and necessity, highlight verifiable expenditure basis.</p>
                </div>

                <div class="gr-slider" data-testid="gr-scoring-slider-ethics">
                  <div class="gr-slider-head">
                    <strong>Risk and Ethics</strong>
                    <span class="gr-slider-val">{{ rubric.ethics }}</span>
                  </div>
                  <v-slider
                    v-model="rubric.ethics"
                    color="blue"
                    :disabled="roundBucket?.submitted"
                    max="100"
                    step="1"
                  />
                  <p class="gr-slider-note">Focus on compliance and data security, provide protection plans for sensitive data.</p>
                </div>

                <v-textarea
                  v-model="roundNote"
                  auto-grow
                  class="gr-textarea"
                  data-testid="gr-scoring-round-note"
                  :disabled="roundBucket?.submitted"
                  label="Round Notes"
                  placeholder="e.g.: Recommend proceeding to re-review, need to supplement baseline publicity and verification scope explanation."
                  rows="2"
                  variant="outlined"
                  @update:model-value="v => store.setRoundNote({ round: activeRound, note: v })"
                />
              </div>
            </div>

            <div class="gr-side">
              <v-card class="gr-subcard" variant="outlined">
                <v-card-title class="gr-subtitle">Entered for This Round</v-card-title>
                <v-card-text>
                  <div class="gr-score-list">
                    <div
                      v-for="item in roundScoreRows"
                      :key="item.key"
                      class="gr-score-item"
                      @click="jumpTo(item.submissionId, item.expertId)"
                    >
                      <div class="gr-score-main">
                        <strong class="gr-score-title">{{ item.subCode }}</strong>
                        <p class="gr-score-sub">{{ item.expertName }} · Total {{ item.total }}</p>
                      </div>
                      <GrantReviewStatusChip :value="activeRound" />
                    </div>
                    <GrantReviewEmptyState v-if="roundScoreRows.length === 0" body="After selecting project and expert, save score to generate records." title="No Scores Entered Yet" />
                  </div>
                </v-card-text>
              </v-card>

              <v-card class="gr-subcard mt-4" variant="outlined">
                <v-card-title class="gr-subtitle">Summary Snapshot</v-card-title>
                <v-card-text>
                  <div class="gr-summary-mini">
                    <div class="gr-mini">
                      <p class="gr-mini-label">Approved Projects</p>
                      <p class="gr-mini-value">{{ store.acceptedSubmissions.length }}</p>
                    </div>
                    <div class="gr-mini">
                      <p class="gr-mini-label">Round Submitted</p>
                      <p class="gr-mini-value">{{ store.stageSummary.roundsSubmitted }}/{{ store.stageSummary.roundsTotal }}</p>
                    </div>
                  </div>
                  <div class="gr-summary-actions">
                    <v-btn class="gr-btn" variant="outlined" @click="activeTab = 'Summary'">Open Summary</v-btn>
                    <v-btn class="gr-btn" variant="outlined" @click="router.push('/apps/grant-review/announcement')">Go to Announcement</v-btn>
                  </div>
                </v-card-text>
              </v-card>
            </div>
          </div>
        </v-card-text>
      </v-card>

      <v-card v-if="activeTab === 'Summary'" class="gr-card" variant="outlined">
        <v-card-title class="gr-card-title">
          Summary and Ranking
          <v-spacer />
          <v-chip class="gr-hint" label size="small" variant="tonal">Weights: Initial 35% · Review 35% · Final 30%</v-chip>
        </v-card-title>
        <v-card-text>
          <div class="gr-table-wrap">
            <v-table class="gr-table" density="compact">
              <thead>
                <tr>
                  <th class="text-left">Rank</th>
                  <th class="text-left">ID</th>
                  <th class="text-left">Project Title</th>
                  <th class="text-left">Field</th>
                  <th class="text-left">Initial</th>
                  <th class="text-left">Review</th>
                  <th class="text-left">Final</th>
                  <th class="text-left">Final</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="row in store.scoringSummaryRows" :key="row.submissionId">
                  <td class="gr-mono">{{ row.rank }}</td>
                  <td class="gr-mono">{{ row.code }}</td>
                  <td class="gr-title-cell">
                    <strong class="gr-title">{{ row.title }}</strong>
                    <p class="gr-sub">{{ row.applicant }}</p>
                  </td>
                  <td>{{ row.field }}</td>
                  <td class="gr-mono">{{ row.perRound['Initial Review'] || '-' }}</td>
                  <td class="gr-mono">{{ row.perRound['Re-review'] || '-' }}</td>
                  <td class="gr-mono">{{ row.perRound['Final Review'] || '-' }}</td>
                  <td class="gr-mono gr-strong">{{ row.finalScore || '-' }}</td>
                </tr>
                <tr v-if="store.scoringSummaryRows.length === 0">
                  <td colspan="8">
                    <GrantReviewEmptyState body="Please complete blind review assignments and enter scores for each round first." title="No Summary Yet" />
                  </td>
                </tr>
              </tbody>
            </v-table>
          </div>

          <div class="gr-minutes">
            <v-textarea
              auto-grow
              label="Meeting Minutes (Summary)"
              :model-value="store.scoring?.minutes?.summary || ''"
              placeholder="Record re-review key points, risk warnings, consensus and disagreements."
              rows="2"
              variant="outlined"
              @update:model-value="v => store.updateMinutes({ summary: v })"
            />
            <v-textarea
              auto-grow
              label="External Statement"
              :model-value="store.scoring?.minutes?.decisionNote || ''"
              placeholder="For announcement and objection handling, publicly expressible content, avoid leaking expert information."
              rows="2"
              variant="outlined"
              @update:model-value="v => store.updateMinutes({ decisionNote: v })"
            />
          </div>
        </v-card-text>
      </v-card>
    </div>
  </GrantReviewShell>
</template>

<script setup>
  import { computed, onMounted, reactive, ref, watch } from 'vue'
  import { useRouter } from 'vue-router'
  import GrantReviewEmptyState from '@/apps/grant-review/components/GrantReviewEmptyState.vue'
  import GrantReviewShell from '@/apps/grant-review/components/GrantReviewShell.vue'
  import GrantReviewStatusChip from '@/apps/grant-review/components/GrantReviewStatusChip.vue'
  import { computeRoundTotal } from '@/apps/grant-review/data/grantReviewMock'
  import { useGrantReviewStore } from '@/apps/grant-review/stores/grantReview'

  const router = useRouter()
  const store = useGrantReviewStore()

  const saveLoading = ref(false)
  const submitLoading = ref(false)

  const activeTab = ref('Scoring')
  let submitTimer = null

  const roundOptions = computed(() => (store.scoring?.roundOrder || ['Initial', 'Review', 'Final']).map(r => ({ title: r, value: r })))
  const activeRound = computed(() => store.scoringRound)
  const roundBucket = computed(() => store.scoring?.rounds?.[activeRound.value] || null)
  const roundNote = computed({
    get () {
      return store.scoring?.rounds?.[activeRound.value]?.note || ''
    },
    set (v) {
      store.setRoundNote({ round: activeRound.value, note: v })
    },
  })

  const assignmentBySub = computed(() => store.assignmentBySubmissionId)
  const expertById = computed(() => store.expertById)

  const submissionOptions = computed(() => (store.acceptedSubmissions || []).map(s => ({ title: `${s.code} · ${s.title}`, value: s.id })))

  const assignedExpertOptions = computed(() => {
    const subId = store.selectedSubmissionId
    const list = assignmentBySub.value[subId] || []
    return list.map(a => {
      const e = expertById.value[a.expertId]
      return { title: `${e?.name || a.expertId} · ${a.role}`, value: a.expertId }
    })
  })

  const rubric = reactive({
    innovation: 80,
    feasibility: 80,
    team: 80,
    budget: 80,
    ethics: 80,
  })

  const totalScore = computed(() => computeRoundTotal(rubric))

  const roundScoreRows = computed(() => {
    const bucket = roundBucket.value
    if (!bucket?.scores) return []
    const rows = []
    for (const subId of Object.keys(bucket.scores)) {
      const byExpert = bucket.scores[subId] || {}
      for (const expertId of Object.keys(byExpert)) {
        const sub = store.submissionById[subId]
        const expert = expertById.value[expertId]
        rows.push({
          key: `${subId}-${expertId}`,
          submissionId: subId,
          expertId,
          subCode: sub?.code || subId,
          expertName: expert?.name || expertId,
          total: computeRoundTotal(byExpert[expertId] || {}),
        })
      }
    }
    rows.sort((a, b) => b.total - a.total)
    return rows.slice(0, 12)
  })

  function loadExistingScore () {
    const bucket = roundBucket.value
    const subId = store.selectedSubmissionId
    const expertId = store.selectedExpertId
    if (!bucket || !subId || !expertId) return
    const existing = bucket.scores?.[subId]?.[expertId]
    if (!existing) return
    rubric.innovation = Number(existing.innovation || 0)
    rubric.feasibility = Number(existing.feasibility || 0)
    rubric.team = Number(existing.team || 0)
    rubric.budget = Number(existing.budget || 0)
    rubric.ethics = Number(existing.ethics || 0)
  }

  function normalizeDefaults () {
    if (assignedExpertOptions.value.length > 0 && !assignedExpertOptions.value.some(o => o.value === store.selectedExpertId)) {
      store.selectExpert(assignedExpertOptions.value[0].value)
    }
    if (submissionOptions.value.length > 0 && !submissionOptions.value.some(o => o.value === store.selectedSubmissionId)) {
      store.selectSubmission(submissionOptions.value[0].value)
    }
  }

  onMounted(() => {
    normalizeDefaults()
    loadExistingScore()
  })

  watch([() => store.selectedSubmissionId, () => store.selectedExpertId, () => activeRound.value], () => {
    normalizeDefaults()
    loadExistingScore()
  })

  function onRoundChange (round) {
    store.setScoringRound(round)
    activeTab.value = 'Scoring'
  }

  function saveScore () {
    if (!store.selectedSubmissionId || !store.selectedExpertId) return
    saveLoading.value = true
    setTimeout(() => {
      store.setScore({
        round: activeRound.value,
        submissionId: store.selectedSubmissionId,
        expertId: store.selectedExpertId,
        rubric: { ...rubric },
      })
      saveLoading.value = false
    }, 500)
  }

  function submitRound () {
    if (submitTimer) return
    submitLoading.value = true
    submitTimer = setTimeout(() => {
      store.submitRound({ round: activeRound.value })
      submitLoading.value = false
      submitTimer = null
    }, 800)
  }

  function jumpTo (submissionId, expertId) {
    store.viewScoringBreakdown({
      round: activeRound.value,
      submissionId,
      expertId,
    })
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

.gr-controls {
  display: grid;
  grid-template-columns: 220px minmax(0, 1fr) 240px auto;
  gap: 10px;
  align-items: end;
}

.gr-field :deep(.v-field) {
  border-radius: 14px;
  border-color: rgba(190, 154, 82, 0.34);
  background: rgba(255, 255, 255, 0.86);
}

.gr-ctrl-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  flex-wrap: wrap;
}

.gr-hint {
  border: 1px solid rgba(190, 154, 82, 0.22);
  background: rgba(255, 255, 255, 0.72);
  color: rgba(10, 24, 56, 0.72);
}

.gr-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.75fr);
  gap: 12px;
  align-items: start;
}

.gr-form {
  padding: 12px 12px;
  border-radius: 16px;
  border: 1px solid rgba(17, 43, 86, 0.10);
  background: rgba(255, 255, 255, 0.70);
}

.gr-form-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
}

.gr-form-code {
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

.gr-form-sub {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.64);
}

.gr-form-meta {
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.gr-note {
  margin-top: 12px;
}

.gr-sliders {
  margin-top: 12px;
  display: grid;
  gap: 12px;
}

.gr-slider {
  padding: 10px 10px;
  border-radius: 16px;
  border: 1px solid rgba(190, 154, 82, 0.18);
  background: rgba(255, 255, 255, 0.76);
}

.gr-slider-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: baseline;
  color: rgba(11, 27, 58, 0.88);
}

.gr-slider-val {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  font-weight: 820;
  color: rgba(17, 43, 86, 0.86);
}

.gr-slider-note {
  margin: 8px 0 0;
  color: rgba(10, 24, 56, 0.60);
  line-height: 1.5;
}

.gr-textarea :deep(.v-field) {
  border-radius: 14px;
  border-color: rgba(190, 154, 82, 0.34);
  background: rgba(255, 255, 255, 0.86);
}

.gr-side {
  min-width: 0;
}

.gr-subcard {
  border-radius: 18px;
  border: 1px solid rgba(190, 154, 82, 0.18);
  background: rgba(255, 255, 255, 0.78);
}

.gr-subtitle {
  font-weight: 760;
  color: rgba(11, 27, 58, 0.90);
}

.gr-score-list {
  display: grid;
  gap: 10px;
}

.gr-score-item {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
  padding: 12px 12px;
  border-radius: 16px;
  border: 1px solid rgba(17, 43, 86, 0.10);
  background: rgba(255, 255, 255, 0.72);
  cursor: pointer;
  transition: box-shadow 0.2s ease, transform 0.2s ease, border-color 0.2s ease;
}

.gr-score-item:hover {
  border-color: rgba(190, 154, 82, 0.34);
  box-shadow: 0 4px 12px rgba(17, 43, 86, 0.08);
  transform: translateY(-1px);
}

.gr-score-item:focus-visible {
  outline: 2px solid rgba(190, 154, 82, 0.6);
  outline-offset: 2px;
}

.gr-score-title {
  display: block;
  color: rgba(11, 27, 58, 0.92);
}

.gr-score-sub {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.62);
}

.gr-summary-mini {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.gr-mini {
  padding: 10px 10px;
  border-radius: 16px;
  border: 1px solid rgba(17, 43, 86, 0.10);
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
  font-weight: 820;
  color: rgba(11, 27, 58, 0.86);
}

.gr-summary-actions {
  margin-top: 12px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.gr-table-wrap {
  margin-top: 8px;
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

.gr-title-cell {
  min-width: 320px;
}

.gr-title {
  display: block;
  color: rgba(11, 27, 58, 0.92);
}

.gr-sub {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.62);
}

.gr-strong {
  font-weight: 850;
  color: rgba(11, 27, 58, 0.92);
}

.gr-minutes {
  margin-top: 14px;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 12px;
}

.gr-minutes :deep(.v-field) {
  border-radius: 14px;
  border-color: rgba(190, 154, 82, 0.34);
  background: rgba(255, 255, 255, 0.86);
}

.gr-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}

@media (max-width: 1120px) {
  .gr-controls {
    grid-template-columns: 1fr;
  }

  .gr-grid {
    grid-template-columns: 1fr;
  }

  .gr-minutes {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .gr-head {
    flex-direction: column;
  }

  .gr-head-actions {
    width: 100%;
    justify-content: flex-start;
  }

  .gr-btn {
    width: 100%;
  }

  .gr-ctrl-actions {
    flex-direction: column;
  }

  .gr-ctrl-actions .v-btn {
    width: 100%;
  }

  .gr-field {
    width: 100%;
  }

  .gr-table-wrap {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }

  .gr-title-cell {
    min-width: 180px;
  }
}
</style>
