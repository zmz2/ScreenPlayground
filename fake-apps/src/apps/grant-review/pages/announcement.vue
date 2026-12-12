<template>
  <GrantReviewShell>
    <div class="gr-page" data-testid="grant-review-announcement">
      <header class="gr-head">
        <div>
          <p class="gr-kicker">Result Announcement</p>
          <h2 class="gr-h2">Announcement Publishing and Objection Handling</h2>
          <p class="gr-lede">Receive objections after publishing announcement, keep traceable resolution records. Recommended to use "publicly expressible" decision notes for external communication.</p>
        </div>
        <div class="gr-head-actions">
          <v-btn class="gr-btn" variant="outlined" data-testid="gr-announcement-generate-draft" @click="store.generateAnnouncementDraft({ fundedCount: 2 })">Generate Draft</v-btn>
          <v-btn class="gr-btn" :disabled="ann?.status === 'Published'" variant="outlined" data-testid="gr-announcement-publish" @click="openPublish">Publish Announcement</v-btn>
          <v-btn class="gr-btn gr-btn-primary" variant="flat" @click="router.push('/apps/grant-review')">Back to Overview</v-btn>
        </div>
      </header>

      <section class="gr-grid">
        <v-card class="gr-card" variant="outlined">
          <v-card-title class="gr-card-title">
            Announcement Status
            <v-spacer />
            <GrantReviewStatusChip :value="ann?.status || 'Not Initialized'" />
          </v-card-title>
          <v-card-text class="gr-status">
            <div class="gr-status-grid">
              <div class="gr-mini">
                <p class="gr-mini-label">Planned Publish Time</p>
                <p class="gr-mini-value">{{ ann?.publishAt || '-' }}</p>
              </div>
              <div class="gr-mini">
                <p class="gr-mini-label">Actually Published</p>
                <p class="gr-mini-value">{{ ann?.publishedAt || '-' }}</p>
              </div>
              <div class="gr-mini">
                <p class="gr-mini-label">Objections Not Resolved</p>
                <p class="gr-mini-value">{{ objectionOpenCount }}</p>
              </div>
            </div>

            <div class="gr-block">
              <p class="gr-block-title">External Statement (Recommended)</p>
              <p class="gr-block-body">{{ publicDecisionNote }}</p>
            </div>
          </v-card-text>
        </v-card>

        <v-card class="gr-card" variant="outlined">
          <v-card-title class="gr-card-title">
            Result List
            <v-spacer />
            <v-btn size="small" variant="text" @click="store.generateAnnouncementDraft({ fundedCount: 2 })">Recalculate by Summary</v-btn>
          </v-card-title>
          <v-card-text>
            <div v-if="hasResult" class="gr-results">
              <div class="gr-split">
                <div class="gr-col">
                  <p class="gr-col-title">Recommended for Funding</p>
                  <div class="gr-cards">
                    <article v-for="item in ann.result.funded" :key="`f-${item.submissionId}`" class="gr-result-card">
                      <div class="gr-result-head">
                        <div>
                          <p class="gr-mono gr-result-code">{{ submissionById[item.submissionId]?.code || item.submissionId }}</p>
                          <strong class="gr-result-title">{{ submissionById[item.submissionId]?.title || '-' }}</strong>
                          <p class="gr-result-sub">{{ submissionById[item.submissionId]?.applicant || '-' }} · Rank {{ item.rank }}</p>
                        </div>
                        <GrantReviewStatusChip value="Recommend Funding" />
                      </div>
                      <div class="gr-result-meta">
                        <v-text-field
                          class="gr-field"
                          density="compact"
                          :disabled="ann.status === 'Published'"
                          hide-details
                          label="Funding Amount (10k)"
                          :model-value="item.amountWan"
                          type="number"
                          variant="outlined"
                          @update:model-value="v => (item.amountWan = Number(v || 0))"
                        />
                        <v-btn size="small" variant="outlined" @click="openObjection(item.submissionId)">Simulate Objection</v-btn>
                      </div>
                      <p class="gr-result-note">{{ item.note }}</p>
                    </article>
                  </div>
                </div>

                <div class="gr-col">
                  <p class="gr-col-title">Not Recommended for Funding</p>
                  <div class="gr-cards">
                    <article v-for="item in ann.result.notFunded" :key="`n-${item.submissionId}`" class="gr-result-card">
                      <div class="gr-result-head">
                        <div>
                          <p class="gr-mono gr-result-code">{{ submissionById[item.submissionId]?.code || item.submissionId }}</p>
                          <strong class="gr-result-title">{{ submissionById[item.submissionId]?.title || '-' }}</strong>
                          <p class="gr-result-sub">{{ submissionById[item.submissionId]?.applicant || '-' }} · Rank {{ item.rank }}</p>
                        </div>
                        <GrantReviewStatusChip value="Not Funded" />
                      </div>
                      <div class="gr-result-meta">
                        <v-btn size="small" variant="outlined" @click="openObjection(item.submissionId)">Simulate Objection</v-btn>
                        <v-btn size="small" variant="text" @click="toScoring(item.submissionId)">Go to Scoring</v-btn>
                      </div>
                      <p class="gr-result-note">{{ item.note }}</p>
                    </article>
                  </div>
                </div>
              </div>
            </div>
            <GrantReviewEmptyState v-else body="Please form ranking on the scoring summary page first, then click generate draft." title="No Result Draft Yet" />
          </v-card-text>
        </v-card>
      </section>

      <v-card class="gr-card" variant="outlined">
        <v-card-title class="gr-card-title">
          Objection Handling
          <v-spacer />
          <v-btn size="small" variant="outlined" @click="openObjection()">New Objection (Simulate)</v-btn>
        </v-card-title>
        <v-card-text>
          <div class="gr-objs">
            <article v-for="obj in (ann?.objections || [])" :key="obj.id" class="gr-obj">
              <div class="gr-obj-head">
                <div class="gr-obj-main">
                  <strong class="gr-obj-title">{{ submissionById[obj.submissionId]?.code || obj.submissionId }} · {{ obj.filedBy }}</strong>
                  <p class="gr-obj-sub">{{ submissionById[obj.submissionId]?.title || '-' }}</p>
                </div>
                <GrantReviewStatusChip :value="obj.status" />
              </div>
              <p class="gr-obj-reason">Reason: {{ obj.reason }}</p>
              <p class="gr-obj-meta">Submitted: {{ obj.filedAt }} · Resolved: {{ obj.decidedAt || '-' }}</p>
              <p v-if="obj.decision" class="gr-obj-meta">Decision: {{ obj.decision }}{{ obj.decisionNote ? ` · ${obj.decisionNote}` : '' }}</p>
              <div class="gr-obj-actions">
                <v-btn :disabled="obj.status === 'Resolved'" size="small" variant="outlined" @click="openResolve(obj)">Resolve</v-btn>
                <v-btn size="small" variant="text" @click="toScoring(obj.submissionId)">Go to Scoring</v-btn>
              </div>
            </article>
            <GrantReviewEmptyState v-if="(ann?.objections || []).length === 0" body="After publishing the announcement, it usually enters the objection acceptance window, this page provides mock process demonstration." title="No Objections Yet" />
          </div>
        </v-card-text>
      </v-card>

      <v-dialog v-model="publishDialog.open" max-width="720">
        <v-card class="gr-dialog" variant="outlined">
          <v-card-title class="gr-card-title">Publish Announcement</v-card-title>
          <v-card-text>
            <p class="gr-dialog-note">Will switch announcement status to "Published" and record publish time. You can fill in external publishing notes.</p>
            <v-textarea
              v-model="publishDialog.note"
              auto-grow
              label="Publish Note"
              placeholder="e.g.: Public notice period 7 days, if you have objections to the result please submit materials according to the process."
              rows="2"
              variant="outlined"
            />
          </v-card-text>
          <v-card-actions>
            <v-spacer />
            <v-btn class="gr-btn" :loading="publishDialog.loading" variant="text" @click="publishDialog.open = false">Cancel</v-btn>
            <v-btn class="gr-btn gr-btn-primary" :loading="publishDialog.loading" variant="flat" data-testid="gr-announcement-confirm-publish" @click="confirmPublish">Confirm Publish</v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>

      <v-dialog v-model="objectionDialog.open" max-width="760">
        <v-card class="gr-dialog" variant="outlined">
          <v-card-title class="gr-card-title">New Objection (Simulate)</v-card-title>
          <v-card-text>
            <v-select
              v-model="objectionDialog.submissionId"
              class="gr-field"
              density="compact"
              hide-details
              :items="submissionOptions"
              label="Related Project"
              variant="outlined"
            />
            <v-text-field
              v-model="objectionDialog.filedBy"
              class="gr-field mt-3"
              density="compact"
              hide-details
              label="Submitter"
              variant="outlined"
            />
            <v-textarea
              v-model="objectionDialog.reason"
              auto-grow
              class="mt-3"
              label="Objection Reason"
              placeholder="e.g.: Request supplement of evaluation comments and scoring basis explanation."
              rows="3"
              variant="outlined"
            />
          </v-card-text>
          <v-card-actions>
            <v-spacer />
            <v-btn class="gr-btn" :loading="objectionDialog.loading" variant="text" @click="objectionDialog.open = false">Cancel</v-btn>
            <v-btn class="gr-btn gr-btn-primary" :loading="objectionDialog.loading" variant="flat" data-testid="gr-announcement-submit-objection" @click="confirmObjection">Submit Objection</v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>

      <v-dialog v-model="resolveDialog.open" max-width="780">
        <v-card class="gr-dialog" variant="outlined">
          <v-card-title class="gr-card-title">Objection Resolution</v-card-title>
          <v-card-text>
            <p class="gr-dialog-note">
              Will write resolution conclusion for <strong class="gr-mono">{{ submissionById[resolveDialog.obj?.submissionId]?.code || '-' }}</strong> objection.
            </p>
            <v-select
              v-model="resolveDialog.decision"
              class="gr-field"
              density="compact"
              hide-details
              :items="decisionOptions"
              label="Resolution Conclusion"
              variant="outlined"
            />
            <v-textarea
              v-model="resolveDialog.note"
              auto-grow
              class="mt-3"
              label="Resolution Note"
              placeholder="e.g.: Maintain conclusion, supplement explanation of scoring weights and consistency verification."
              rows="3"
              variant="outlined"
            />
          </v-card-text>
          <v-card-actions>
            <v-spacer />
            <v-btn class="gr-btn" :loading="resolveDialog.loading" variant="text" @click="resolveDialog.open = false">Cancel</v-btn>
            <v-btn class="gr-btn gr-btn-primary" :loading="resolveDialog.loading" variant="flat" data-testid="gr-announcement-confirm-resolve" @click="confirmResolve">Confirm Resolution</v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>
    </div>
  </GrantReviewShell>
</template>

<script setup>
  import { computed, reactive } from 'vue'
  import { useRouter } from 'vue-router'
  import GrantReviewEmptyState from '@/apps/grant-review/components/GrantReviewEmptyState.vue'
  import GrantReviewShell from '@/apps/grant-review/components/GrantReviewShell.vue'
  import GrantReviewStatusChip from '@/apps/grant-review/components/GrantReviewStatusChip.vue'
  import { useGrantReviewStore } from '@/apps/grant-review/stores/grantReview'

  const router = useRouter()
  const store = useGrantReviewStore()

  const ann = computed(() => store.announcement)
  const submissionById = computed(() => store.submissionById)

  const hasResult = computed(() => {
    return Boolean(ann.value?.result?.funded?.length || ann.value?.result?.notFunded?.length)
  })

  const objectionOpenCount = computed(() => (ann.value?.objections || []).filter(o => o.status !== 'Resolved').length)

  const publicDecisionNote = computed(() => {
    const explicit = String(store.scoring?.minutes?.decisionNote || '').trim()
    if (explicit) return explicit
    return 'This announcement is for process demonstration. External statement recommended to only include ranking method and public notice window, not expert information or individual score details.'
  })

  const submissionOptions = computed(() => (store.submissions || []).map(s => ({ title: `${s.code} · ${s.title}`, value: s.id })))

  const publishDialog = reactive({ open: false, note: '', loading: false })
  const objectionDialog = reactive({ open: false, submissionId: '', filedBy: 'Applicant (Simulate)', reason: '', loading: false })
  const resolveDialog = reactive({ open: false, obj: null, decision: 'Maintain Conclusion', note: '', loading: false })

  const decisionOptions = ['Maintain Conclusion', 'Supplementary Explanation', 'Adjust Ranking (Simulate)']

  function openPublish () {
    publishDialog.open = true
    publishDialog.note = ''
  }

  function confirmPublish () {
    publishDialog.loading = true
    setTimeout(() => {
      store.publishAnnouncement({ note: publishDialog.note })
      publishDialog.loading = false
      publishDialog.open = false
    }, 700)
  }

  function openObjection (submissionId = '') {
    objectionDialog.open = true
    objectionDialog.submissionId = submissionId || store.selectedSubmissionId || (store.submissions[0]?.id || '')
    objectionDialog.filedBy = 'Applicant (Simulate)'
    objectionDialog.reason = ''
  }

  function confirmObjection () {
    if (!objectionDialog.submissionId) {
      store.fileObjection({
        submissionId: store.selectedSubmissionId || store.submissions[0]?.id || '',
        filedBy: objectionDialog.filedBy,
        reason: objectionDialog.reason || 'Applicant files objection (simulate)',
      })
      objectionDialog.open = false
      return
    }
    objectionDialog.loading = true
    setTimeout(() => {
      store.fileObjection({
        submissionId: objectionDialog.submissionId,
        filedBy: objectionDialog.filedBy,
        reason: objectionDialog.reason,
      })
      objectionDialog.loading = false
      objectionDialog.open = false
    }, 600)
  }

  function openResolve (obj) {
    resolveDialog.open = true
    resolveDialog.obj = obj
    resolveDialog.decision = 'Maintain Conclusion'
    resolveDialog.note = ''
  }

  function confirmResolve () {
    if (!resolveDialog.obj?.id) {
      resolveDialog.open = false
      return
    }
    resolveDialog.loading = true
    setTimeout(() => {
      store.resolveObjection({
        id: resolveDialog.obj.id,
        decision: resolveDialog.decision,
        note: resolveDialog.note,
      })
      resolveDialog.loading = false
      resolveDialog.open = false
    }, 600)
  }

  function toScoring (submissionId) {
    store.selectSubmission(submissionId)
    router.push('/apps/grant-review/scoring')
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
  grid-template-columns: minmax(0, 0.7fr) minmax(0, 1.3fr);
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

.gr-status-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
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

.gr-block {
  margin-top: 12px;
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

.gr-block-body {
  margin: 8px 0 0;
  color: rgba(10, 24, 56, 0.66);
  line-height: 1.6;
}

.gr-results {
  display: grid;
  gap: 12px;
}

.gr-split {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
}

.gr-col-title {
  margin: 0 0 10px;
  font-size: 0.78rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: rgba(17, 43, 86, 0.70);
}

.gr-cards {
  display: grid;
  gap: 10px;
}

.gr-result-card {
  padding: 12px 12px;
  border-radius: 16px;
  border: 1px solid rgba(17, 43, 86, 0.10);
  background: rgba(255, 255, 255, 0.72);
  transition: box-shadow 0.2s ease, transform 0.2s ease, border-color 0.2s ease;
}

.gr-result-card:hover {
  border-color: rgba(190, 154, 82, 0.34);
  box-shadow: 0 4px 12px rgba(17, 43, 86, 0.08);
  transform: translateY(-1px);
}

.gr-result-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
}

.gr-result-code {
  margin: 0;
  color: rgba(17, 43, 86, 0.72);
}

.gr-result-title {
  display: block;
  margin-top: 6px;
  color: rgba(11, 27, 58, 0.92);
  line-height: 1.35;
}

.gr-result-sub {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.62);
}

.gr-result-meta {
  margin-top: 10px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-items: end;
  justify-content: space-between;
}

.gr-field {
  min-width: 200px;
}

.gr-field :deep(.v-field) {
  border-radius: 14px;
  border-color: rgba(190, 154, 82, 0.34);
  background: rgba(255, 255, 255, 0.86);
}

.gr-result-note {
  margin: 10px 0 0;
  color: rgba(10, 24, 56, 0.64);
  line-height: 1.55;
}

.gr-objs {
  display: grid;
  gap: 10px;
}

.gr-obj {
  padding: 12px 12px;
  border-radius: 16px;
  border: 1px solid rgba(17, 43, 86, 0.10);
  background: rgba(255, 255, 255, 0.72);
  transition: box-shadow 0.2s ease, transform 0.2s ease, border-color 0.2s ease;
}

.gr-obj:hover {
  border-color: rgba(190, 154, 82, 0.34);
  box-shadow: 0 4px 12px rgba(17, 43, 86, 0.08);
  transform: translateY(-1px);
}

.gr-obj-head {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
}

.gr-obj-title {
  display: block;
  color: rgba(11, 27, 58, 0.92);
}

.gr-obj-sub {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.62);
  line-height: 1.45;
}

.gr-obj-reason {
  margin: 10px 0 0;
  color: rgba(10, 24, 56, 0.66);
  line-height: 1.55;
}

.gr-obj-meta {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.56);
}

.gr-obj-actions {
  margin-top: 10px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.gr-dialog {
  border-radius: 18px;
  border: 1px solid rgba(190, 154, 82, 0.22);
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 16px 48px rgba(17, 43, 86, 0.18);
}

.gr-dialog-note {
  margin: 0 0 12px;
  color: rgba(10, 24, 56, 0.66);
  line-height: 1.55;
}

.gr-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}

.gr-hint {
  border: 1px solid rgba(190, 154, 82, 0.22);
  background: rgba(255, 255, 255, 0.72);
  color: rgba(10, 24, 56, 0.72);
}

@media (max-width: 1120px) {
  .gr-grid {
    grid-template-columns: 1fr;
  }

  .gr-status-grid {
    grid-template-columns: 1fr;
  }

  .gr-split {
    grid-template-columns: 1fr;
  }
}
</style>
