<template>
  <GrantReviewShell>
    <div class="gr-page" data-testid="grant-review-index">
      <header class="gr-head">
        <div>
          <p class="gr-kicker">Overview</p>
          <h2 class="gr-h2">Keep the Review Loop Running</h2>
          <p class="gr-lede">
            Organized by batch, connecting acceptance, blind review assignment, round scoring, avoidance adjustment and announcement objection handling.
          </p>
        </div>
        <div class="gr-head-actions">
          <v-btn class="gr-btn" variant="outlined" @click="router.push('/apps/grant-review/submission')">Start Acceptance</v-btn>
          <v-btn class="gr-btn gr-btn-primary" variant="flat" @click="router.push(store.currentStagePath)">Continue Current Stage</v-btn>
        </div>
      </header>

      <GrantReviewFlowBar
        :current-id="store.flowStages.current?.id || ''"
        :stages="store.flowStages.items"
        @navigate="router.push"
      />

      <section class="gr-grid gr-kpis">
        <v-card class="gr-card" variant="outlined">
          <v-card-text>
            <p class="gr-stat-label">Total Submissions</p>
            <p class="gr-stat-value">{{ summary.total }}</p>
            <p class="gr-stat-note">Current batch intake volume</p>
          </v-card-text>
        </v-card>

        <v-card class="gr-card" variant="outlined">
          <v-card-text>
            <p class="gr-stat-label">Accepted</p>
            <p class="gr-stat-value">{{ summary.accepted }}</p>
            <p class="gr-stat-note">Returned {{ summary.returned }} · Rejected {{ summary.rejected }}</p>
          </v-card-text>
        </v-card>

        <v-card class="gr-card" variant="outlined">
          <v-card-text>
            <p class="gr-stat-label">Pending Assignment</p>
            <p class="gr-stat-value">{{ summary.assignmentsNeeded }}</p>
            <p class="gr-stat-note">Accepted but not meeting 2 reviewers</p>
          </v-card-text>
        </v-card>

        <v-card class="gr-card" variant="outlined">
          <v-card-text>
            <p class="gr-stat-label">Rounds Submitted</p>
            <p class="gr-stat-value">{{ summary.roundsSubmitted }}/{{ summary.roundsTotal }}</p>
            <p class="gr-stat-note">Initial/Review/Final lock status</p>
          </v-card-text>
        </v-card>
      </section>

      <section class="gr-grid gr-panels">
        <v-card class="gr-card" variant="outlined">
          <v-card-title class="gr-card-title">
            To-do List
            <v-spacer />
            <v-btn size="small" variant="text" @click="router.push(store.currentStagePath)">Go to Current Stage</v-btn>
          </v-card-title>
          <v-card-text>
            <div v-if="todos.length > 0" class="gr-todos">
              <button
                v-for="todo in todos"
                :key="todo.id"
                class="gr-todo"
                type="button"
                @click="router.push(todo.path)"
              >
                <div class="gr-todo-main">
                  <strong class="gr-todo-title">{{ todo.title }}</strong>
                  <p class="gr-todo-note">{{ todo.note }}</p>
                </div>
                <GrantReviewStatusChip :value="todo.badge" />
              </button>
            </div>
            <GrantReviewEmptyState v-else body="Current batch has no pending items, process can proceed to announcement stage." title="All Done" />
          </v-card-text>
        </v-card>

        <v-card class="gr-card" variant="outlined">
          <v-card-title class="gr-card-title">Batch Summary</v-card-title>
          <v-card-text>
            <div class="gr-batch-summary">
              <div class="gr-mini">
                <p class="gr-mini-label">Batch</p>
                <p class="gr-mini-value">{{ store.selectedBatch?.label || '-' }}</p>
              </div>
              <div class="gr-mini">
                <p class="gr-mini-label">Window</p>
                <p class="gr-mini-value">{{ store.selectedBatch?.window || '-' }}</p>
              </div>
              <div class="gr-mini">
                <p class="gr-mini-label">Committee</p>
                <p class="gr-mini-value">{{ store.selectedBatch?.committee || '-' }}</p>
              </div>
            </div>

            <div class="gr-mini-actions">
              <v-btn class="gr-btn" variant="outlined" @click="router.push('/apps/grant-review/blind-assignment')">Assign Blind Review</v-btn>
              <v-btn class="gr-btn" variant="outlined" @click="router.push('/apps/grant-review/scoring')">Start Scoring</v-btn>
              <v-btn class="gr-btn" variant="outlined" @click="router.push('/apps/grant-review/announcement')">Draft Announcement</v-btn>
            </div>
          </v-card-text>
        </v-card>
      </section>
    </div>
  </GrantReviewShell>
</template>

<script setup>
  import { computed } from 'vue'
  import { useRouter } from 'vue-router'
  import GrantReviewEmptyState from '@/apps/grant-review/components/GrantReviewEmptyState.vue'
  import GrantReviewFlowBar from '@/apps/grant-review/components/GrantReviewFlowBar.vue'
  import GrantReviewShell from '@/apps/grant-review/components/GrantReviewShell.vue'
  import GrantReviewStatusChip from '@/apps/grant-review/components/GrantReviewStatusChip.vue'
  import { useGrantReviewStore } from '@/apps/grant-review/stores/grantReview'

  const router = useRouter()
  const store = useGrantReviewStore()

  const summary = computed(() => store.stageSummary)

  const todos = computed(() => {
    const s = store.stageSummary
    const items = []

    const acceptanceDone = s.total > 0 && s.total === s.accepted + s.returned + s.rejected
    if (!acceptanceDone) {
      items.push({
        id: 'todo-acceptance',
        title: 'Complete Formal Review and Acceptance',
        note: 'Handle pending items: Accept / Return for revision / Reject.',
        badge: 'Pending',
        path: '/apps/grant-review/submission',
      })
    }

    if (s.assignmentsNeeded > 0) {
      items.push({
        id: 'todo-assign',
        title: 'Complete Blind Review Assignment',
        note: `${s.assignmentsNeeded} accepted items still need 2 expert assignments.`,
        badge: 'Drafting',
        path: '/apps/grant-review/blind-assignment',
      })
    }

    if (s.roundsSubmitted < s.roundsTotal) {
      items.push({
        id: 'todo-scoring',
        title: 'Progress Round Scoring and Submit',
        note: `${s.roundsSubmitted}/${s.roundsTotal} rounds submitted. Recommend completing initial review first, then proceed to review/final.`,
        badge: 'In Progress',
        path: '/apps/grant-review/scoring',
      })
    }

    if (s.avoidanceOpen > 0) {
      items.push({
        id: 'todo-avoidance',
        title: 'Handle Avoidance Declarations',
        note: `${s.avoidanceOpen} avoidance records pending, may affect assignment and scoring.`,
        badge: 'Pending',
        path: '/apps/grant-review/avoidance',
      })
    }

    if (s.objectionsOpen > 0) {
      items.push({
        id: 'todo-objection',
        title: 'Conclude Objection Handling',
        note: `${s.objectionsOpen} objections not yet concluded.`,
        badge: 'In Progress',
        path: '/apps/grant-review/announcement',
      })
    }

    return items.slice(0, 6)
  })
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
  box-shadow: 0 2px 8px rgba(11, 27, 58, 0.2);
}

.gr-btn-primary:hover {
  background: linear-gradient(180deg, rgba(17, 43, 86, 0.98), rgba(23, 55, 102, 0.98));
  box-shadow: 0 4px 16px rgba(11, 27, 58, 0.25);
}

.gr-grid {
  display: grid;
  gap: 12px;
}

.gr-kpis {
  grid-template-columns: repeat(4, minmax(0, 1fr));
}

.gr-panels {
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
}

.gr-card {
  border-radius: 18px;
  border: 1px solid rgba(190, 154, 82, 0.22);
  background: rgba(255, 255, 255, 0.82);
  transition: box-shadow 0.25s ease, transform 0.25s ease;
}

.gr-card:hover {
  box-shadow: 0 8px 24px rgba(17, 43, 86, 0.1);
  transform: translateY(-2px);
}

.gr-card-title {
  font-weight: 760;
  color: rgba(11, 27, 58, 0.92);
}

.gr-stat-label {
  margin: 0;
  font-size: 0.78rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: rgba(17, 43, 86, 0.78);
}

.gr-stat-value {
  margin: 8px 0 0;
  font-size: 1.7rem;
  font-weight: 820;
  letter-spacing: -0.03em;
  color: rgba(11, 27, 58, 0.94);
}

.gr-stat-note {
  margin: 8px 0 0;
  color: rgba(10, 24, 56, 0.74);
}

.gr-todos {
  display: grid;
  gap: 10px;
}

.gr-todo {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: flex-start;
  padding: 12px 12px;
  border-radius: 16px;
  border: 1px solid rgba(17, 43, 86, 0.10);
  background: rgba(255, 255, 255, 0.72);
  cursor: pointer;
  text-align: left;
  transition: box-shadow 0.2s ease, transform 0.2s ease, border-color 0.2s ease;
}

.gr-todo:hover {
  border-color: rgba(190, 154, 82, 0.34);
  box-shadow: 0 4px 12px rgba(17, 43, 86, 0.08);
  transform: translateY(-1px);
}

.gr-todo:focus-visible {
  outline: 2px solid rgba(190, 154, 82, 0.6);
  outline-offset: 2px;
}

.gr-todo-title {
  display: block;
  color: rgba(11, 27, 58, 0.92);
}

.gr-todo-note {
  margin: 6px 0 0;
  color: rgba(10, 24, 56, 0.74);
  line-height: 1.5;
}

.gr-batch-summary {
  display: grid;
  gap: 10px;
}

.gr-mini {
  padding: 10px 10px;
  border-radius: 16px;
  border: 1px solid rgba(17, 43, 86, 0.10);
  background: rgba(255, 255, 255, 0.66);
}

.gr-mini-label {
  margin: 0;
  font-size: 0.75rem;
  letter-spacing: 0.16em;
  text-transform: uppercase;
  color: rgba(17, 43, 86, 0.76);
}

.gr-mini-value {
  margin: 6px 0 0;
  color: rgba(11, 27, 58, 0.84);
  line-height: 1.55;
}

.gr-mini-actions {
  margin-top: 12px;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

@media (max-width: 1000px) {
  .gr-kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .gr-panels {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 768px) {
  .gr-kpis {
    grid-template-columns: 1fr;
  }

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

  .gr-mini-actions {
    flex-direction: column;
  }

  .gr-mini-actions .v-btn {
    width: 100%;
  }
}
</style>
