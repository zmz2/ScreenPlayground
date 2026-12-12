<template>
  <GrantReviewShell>
    <div class="gr-page" data-testid="grant-review-submission">
      <header class="gr-head">
        <div>
          <p class="gr-kicker">Submission Acceptance</p>
          <h2 class="gr-h2">Formal Review and Acceptance</h2>
          <p class="gr-lede">Write clear acceptance conclusions for each submission and keep records. All records are written to local mock.</p>
        </div>
        <div class="gr-head-actions">
          <v-btn class="gr-btn" variant="outlined" @click="router.push('/apps/grant-review/blind-assignment')">Go to Blind Review</v-btn>
          <v-btn class="gr-btn gr-btn-primary" variant="flat" @click="router.push('/apps/grant-review')">Back to Overview</v-btn>
        </div>
      </header>

      <section class="gr-grid">
        <v-card class="gr-card" variant="outlined">
          <v-card-title class="gr-card-title">
            Submissions List
            <v-spacer />
            <v-btn size="small" variant="outlined" data-testid="gr-submission-sort-date" @click="sortByDate">Sort by Date</v-btn>
            <v-btn size="small" variant="outlined" data-testid="gr-submission-sort-funding" @click="sortByFunding">Sort by Funding</v-btn>
            <GrantReviewStatusChip :value="`${store.filteredSubmissions.length}/${store.submissions.length}`" />
          </v-card-title>
          <v-card-text>
            <div class="gr-filters">
              <v-text-field
                class="gr-field"
                data-testid="gr-submission-search"
                density="compact"
                hide-details
                label="Search"
                :model-value="store.ui.submissionKeyword"
                placeholder="Title / Code / Applicant / Institution / Keywords"
                variant="outlined"
                @update:model-value="v => store.setSubmissionUi({ submissionKeyword: v })"
              />
              <v-select
                class="gr-field"
                data-testid="gr-submission-status-filter"
                density="compact"
                hide-details
                :items="statusOptions"
                label="Acceptance Status"
                :model-value="store.ui.submissionStatus"
                variant="outlined"
                @update:model-value="v => store.setSubmissionUi({ submissionStatus: v })"
              />
            </div>

            <div class="gr-table-wrap">
              <v-table class="gr-table" density="compact">
                <thead>
                  <tr>
                    <th class="text-left">Code</th>
                    <th class="text-left">Project Title</th>
                    <th class="text-left">Applicant</th>
                    <th class="text-left">Institution</th>
                    <th class="text-left">Field</th>
                    <th class="text-left sortable-header" @click="sortByDate">
                      Date <span v-if="store.ui.submissionSortBy === 'date'">{{ store.ui.submissionSortDir === 'desc' ? '▼' : '▲' }}</span>
                    </th>
                    <th class="text-left sortable-header" @click="sortByFunding">
                      Budget <span v-if="store.ui.submissionSortBy === 'funding'">{{ store.ui.submissionSortDir === 'asc' ? '▲' : '▼' }}</span>
                    </th>
                    <th class="text-left">Status</th>
                    <th class="text-left">Action</th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="row in store.filteredSubmissions"
                    :key="row.id"
                    class="gr-row"
                    :class="{ active: row.id === store.selectedSubmissionId }"
                    :data-testid="`gr-submission-row-${row.id}`"
                    @click="store.selectSubmission(row.id)"
                  >
                    <td class="gr-mono">{{ row.code }}</td>
                    <td class="gr-title-cell">
                      <strong class="gr-title">{{ row.title }}</strong>
                      <div class="gr-tags">
                        <v-chip
                          v-for="kw in (row.keywords || []).slice(0, 3)"
                          :key="`${row.id}-${kw}`"
                          class="gr-tag"
                          label
                          size="x-small"
                          variant="tonal"
                        >
                          {{ kw }}
                        </v-chip>
                      </div>
                    </td>
                    <td>{{ row.applicant }}</td>
                    <td>{{ row.institution }}</td>
                    <td>{{ row.field }}</td>
                    <td class="gr-mono">{{ row.history?.[0]?.time || '-' }}</td>
                    <td class="gr-mono">{{ formatMoneyWan(row.requestedWan) }}</td>
                    <td>
                      <GrantReviewStatusChip :value="row.acceptanceStatus" />
                    </td>
                    <td>
                      <div class="gr-actions">
                        <v-btn
                          :disabled="row.acceptanceStatus === 'Approved'"
                          size="small"
                          variant="outlined"
                          :data-testid="`gr-submission-accept-${row.id}`"
                          @click.stop="openDecision(row, 'Approved')"
                        >
                          Accept
                        </v-btn>
                        <v-btn
                          :disabled="row.acceptanceStatus === 'Returned for Revision'"
                          size="small"
                          variant="outlined"
                          :data-testid="`gr-submission-return-${row.id}`"
                          @click.stop="openDecision(row, 'Returned for Revision')"
                        >
                          Return
                        </v-btn>
                        <v-btn
                          class="gr-danger"
                          :disabled="row.acceptanceStatus === 'Not Accepted'"
                          size="small"
                          variant="text"
                          :data-testid="`gr-submission-reject-${row.id}`"
                          @click.stop="openDecision(row, 'Not Accepted')"
                        >
                          Reject
                        </v-btn>
                      </div>
                    </td>
                  </tr>
                  <tr v-if="store.filteredSubmissions.length === 0">
                    <td colspan="8">
                      <GrantReviewEmptyState body="Please adjust search keywords or filter conditions." title="No matching results" />
                    </td>
                  </tr>
                </tbody>
              </v-table>
            </div>
          </v-card-text>
        </v-card>

        <v-card class="gr-card" variant="outlined">
          <v-card-title class="gr-card-title">
            Submission Details
            <v-spacer />
            <GrantReviewStatusChip :value="store.selectedSubmission?.acceptanceStatus || ''" />
          </v-card-title>
          <v-card-text v-if="store.selectedSubmission" class="gr-detail">
            <div class="gr-detail-head">
              <div class="gr-detail-main">
                <p class="gr-mono gr-detail-code">{{ store.selectedSubmission.code }}</p>
                <h3 class="gr-h3">{{ store.selectedSubmission.title }}</h3>
                <p class="gr-detail-sub">
                  {{ store.selectedSubmission.applicant }} · {{ store.selectedSubmission.institution }} · {{ store.selectedSubmission.field }}
                </p>
              </div>
              <div class="gr-detail-meta">
                <div class="gr-meta-box">
                  <p class="gr-mini-label">Budget</p>
                  <p class="gr-mini-value">{{ formatMoneyWan(store.selectedSubmission.requestedWan) }}</p>
                </div>
                <div class="gr-meta-box">
                  <p class="gr-mini-label">Attachments</p>
                  <p class="gr-mini-value">{{ (store.selectedSubmission.attachments || []).length }} files</p>
                </div>
              </div>
            </div>

            <div class="gr-block">
              <p class="gr-block-title">Abstract</p>
              <p class="gr-block-body">{{ store.selectedSubmission.abstract }}</p>
            </div>

            <div class="gr-block">
              <p class="gr-block-title">Ethics and Compliance</p>
              <p class="gr-block-body">{{ store.selectedSubmission.ethics }}</p>
            </div>

            <div class="gr-block">
              <p class="gr-block-title">Keywords</p>
              <div class="gr-keywords">
                <v-chip
                  v-for="kw in store.selectedSubmission.keywords || []"
                  :key="`kw-${kw}`"
                  class="gr-tag"
                  label
                  size="small"
                  variant="tonal"
                >
                  {{ kw }}
                </v-chip>
              </div>
            </div>

            <div class="gr-block">
              <p class="gr-block-title">Attachments</p>
              <div class="gr-attachments">
                <div
                  v-for="file in store.selectedSubmission.attachments || []"
                  :key="file.id"
                  class="gr-attachment"
                >
                  <strong class="gr-attachment-name">{{ file.name }}</strong>
                  <span class="gr-attachment-kind">{{ file.kind }}</span>
                </div>
                <p v-if="(store.selectedSubmission.attachments || []).length === 0" class="gr-muted">No attachments.</p>
              </div>
            </div>

            <div class="gr-block">
              <p class="gr-block-title">Processing Records</p>
              <div class="gr-history">
                <article v-for="item in store.selectedSubmission.history || []" :key="item.time" class="gr-history-item">
                  <strong class="gr-history-title">{{ item.title }}</strong>
                  <p class="gr-history-detail">{{ item.detail }}</p>
                  <small class="gr-history-time">{{ item.time }}</small>
                </article>
                <p v-if="(store.selectedSubmission.history || []).length === 0" class="gr-muted">No records yet.</p>
              </div>
            </div>
          </v-card-text>
          <v-card-text v-else>
            <GrantReviewEmptyState body="Please select a submission from the list on the left." title="No submission selected" />
          </v-card-text>
        </v-card>
      </section>

      <v-dialog v-model="dialog.open" max-width="680">
        <v-card class="gr-dialog" variant="outlined">
          <v-card-title class="gr-card-title">Acceptance Conclusion: {{ dialog.status }}</v-card-title>
          <v-card-text>
            <p class="gr-dialog-note">
              Will write conclusion for <strong class="gr-mono">{{ dialog.submission?.code }}</strong> and record notes.
            </p>
            <v-textarea
              v-model="dialog.note"
              auto-grow
              data-testid="gr-submission-decision-note"
              label="Notes"
              placeholder="e.g. Budget category description incomplete, please supplement proof materials."
              rows="3"
              variant="outlined"
            />
          </v-card-text>
          <v-card-actions>
            <v-spacer />
            <v-btn class="gr-btn" :loading="dialog.loading" variant="text" @click="dialog.open = false">Cancel</v-btn>
            <v-btn class="gr-btn gr-btn-primary" :loading="dialog.loading" variant="flat" data-testid="gr-submission-confirm-decision" @click="confirmDecision">Confirm and Write</v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>
    </div>
  </GrantReviewShell>
</template>

<script setup>
  import { onMounted, reactive } from 'vue'
  import { useRouter } from 'vue-router'
  import GrantReviewEmptyState from '@/apps/grant-review/components/GrantReviewEmptyState.vue'
  import GrantReviewShell from '@/apps/grant-review/components/GrantReviewShell.vue'
  import GrantReviewStatusChip from '@/apps/grant-review/components/GrantReviewStatusChip.vue'
  import { formatMoneyWan } from '@/apps/grant-review/data/grantReviewMock'
  import { useGrantReviewStore } from '@/apps/grant-review/stores/grantReview'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const store = useGrantReviewStore()

  onMounted(() => {
    store.navigateToSubmissionList()
  })

  function sortByDate () {
    store.sortSubmissionsByDate('desc')
  }

  function sortByFunding () {
    store.sortSubmissionsByFunding('asc')
  }

  const statusOptions = [
    { title: 'All', value: 'all' },
    { title: 'Pending Acceptance', value: 'Pending Acceptance' },
    { title: 'Passed', value: 'Passed' },
    { title: 'Returned for Revision', value: 'Returned for Revision' },
    { title: 'Not Accepted', value: 'Not Accepted' },
  ]

  const dialog = reactive({
    open: false,
    status: '',
    note: '',
    submission: null,
    loading: false,
  })

  function openDecision (row, status) {
    dialog.open = true
    dialog.status = status
    dialog.submission = row
    dialog.note = ''
  }

  function confirmDecision () {
    if (!dialog.submission?.id || !dialog.status) {
      eventBus.emit('apps:grant-review:toast', { message: 'Data incomplete, cannot write conclusion', type: 'error' })
      dialog.open = false
      return
    }
    dialog.loading = true
    setTimeout(() => {
      store.updateAcceptance(dialog.submission.id, dialog.status, dialog.note)
      dialog.loading = false
      dialog.open = false
    }, 600)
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
  grid-template-columns: minmax(0, 1.25fr) minmax(0, 0.95fr);
  gap: 12px;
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

.gr-filters {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 240px;
  gap: 10px;
  margin-bottom: 12px;
}

.gr-field :deep(.v-field) {
  border-radius: 14px;
  border-color: rgba(190, 154, 82, 0.34);
  background: rgba(255, 255, 255, 0.86);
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

.gr-row {
  cursor: pointer;
}

.sortable-header {
  cursor: pointer;
  user-select: none;
}

.sortable-header:hover {
  color: rgba(190, 154, 82, 0.9);
}

.gr-row.active td {
  background: rgba(255, 251, 239, 0.82);
  box-shadow: inset 0 0 0 2px rgba(190, 154, 82, 0.35);
}

.gr-title-cell {
  min-width: 320px;
}

.gr-title {
  display: block;
  color: rgba(11, 27, 58, 0.92);
}

.gr-tags {
  margin-top: 6px;
  display: flex;
  gap: 6px;
  flex-wrap: wrap;
}

.gr-tag {
  border: 1px solid rgba(190, 154, 82, 0.22);
  color: rgba(11, 27, 58, 0.78);
}

.gr-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.gr-danger {
  color: rgba(155, 52, 52, 0.92);
}

.gr-detail {
  display: grid;
  gap: 12px;
}

.gr-detail-head {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 220px;
  gap: 12px;
  padding: 12px 12px;
  border-radius: 16px;
  border: 1px solid rgba(17, 43, 86, 0.10);
  background: rgba(255, 255, 255, 0.72);
}

.gr-detail-code {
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

.gr-detail-sub {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.64);
}

.gr-detail-meta {
  display: grid;
  gap: 10px;
  align-content: start;
}

.gr-meta-box {
  padding: 10px 10px;
  border-radius: 16px;
  border: 1px solid rgba(190, 154, 82, 0.22);
  background: rgba(255, 255, 255, 0.72);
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

.gr-block-body {
  margin: 8px 0 0;
  color: rgba(10, 24, 56, 0.66);
  line-height: 1.6;
}

.gr-keywords {
  margin-top: 10px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.gr-attachments {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.gr-attachment {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: center;
  padding: 10px 10px;
  border-radius: 14px;
  border: 1px solid rgba(190, 154, 82, 0.18);
  background: rgba(255, 255, 255, 0.72);
}

.gr-attachment-name {
  color: rgba(11, 27, 58, 0.88);
}

.gr-attachment-kind {
  font-size: 0.84rem;
  color: rgba(10, 24, 56, 0.58);
}

.gr-history {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.gr-history-item {
  padding: 10px 10px;
  border-radius: 14px;
  border: 1px solid rgba(17, 43, 86, 0.10);
  background: rgba(255, 255, 255, 0.72);
}

.gr-history-title {
  display: block;
  color: rgba(11, 27, 58, 0.90);
}

.gr-history-detail {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.66);
  line-height: 1.55;
}

.gr-history-time {
  display: block;
  margin-top: 6px;
  color: rgba(10, 24, 56, 0.52);
}

.gr-muted {
  margin: 10px 0 0;
  color: rgba(10, 24, 56, 0.68);
}

.gr-dialog {
  border-radius: 18px;
  border: 1px solid rgba(190, 154, 82, 0.22);
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 16px 48px rgba(17, 43, 86, 0.18);
}

.gr-mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
}

.gr-dialog {
  border-radius: 18px;
  border: 1px solid rgba(190, 154, 82, 0.22);
  background: rgba(255, 255, 255, 0.92);
}

.gr-dialog-note {
  margin: 0 0 12px;
  color: rgba(10, 24, 56, 0.66);
}

@media (max-width: 1060px) {
  .gr-grid {
    grid-template-columns: 1fr;
  }

  .gr-filters {
    grid-template-columns: 1fr;
  }

  .gr-detail-head {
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
    gap: 8px;
  }

  .gr-btn {
    width: 100%;
  }

  .gr-actions {
    flex-direction: column;
  }

  .gr-actions .v-btn {
    width: 100%;
  }

  .gr-table-wrap {
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
  }

  .gr-title-cell {
    min-width: 160px;
  }

  .gr-field :deep(.v-field) {
    max-width: 100%;
  }

  .v-select,
  .v-text-field {
    width: 100%;
  }
}
</style>
