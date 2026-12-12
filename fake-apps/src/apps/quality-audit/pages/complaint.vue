<template>
  <QualityAuditShell>
    <div class="qa-page">
      <header class="qa-head">
        <div>
          <p class="qa-kicker">Complaint Management</p>
          <h2 class="qa-h2">Customer Complaint Registration, Processing & SLA Tracking</h2>
          <p class="qa-lede">Quickly respond to customer feedback, link to internal CAPA process, and form complete quality closure management.</p>
        </div>
      </header>

      <section class="qa-kpis">
        <v-card class="qa-card" variant="outlined">
          <v-card-text>
            <p class="qa-stat-label">Total Complaints</p>
            <p class="qa-stat-value">{{ store.complaintStats.total }}</p>
            <p class="qa-stat-note">Total Registered</p>
          </v-card-text>
        </v-card>
        <v-card class="qa-card" variant="outlined">
          <v-card-text>
            <p class="qa-stat-label">In Progress</p>
            <p class="qa-stat-value" style="color: #f57c00">{{ store.complaintStats.open }}</p>
            <p class="qa-stat-note">Awaiting Processing</p>
          </v-card-text>
        </v-card>
        <v-card class="qa-card" variant="outlined">
          <v-card-text>
            <p class="qa-stat-label">Closed</p>
            <p class="qa-stat-value" style="color: #2e7d32">{{ store.complaintStats.closed }}</p>
            <p class="qa-stat-note">Processing Completed</p>
          </v-card-text>
        </v-card>
        <v-card class="qa-card" variant="outlined">
          <v-card-text>
            <p class="qa-stat-label">Major Complaints</p>
            <p class="qa-stat-value" style="color: #c62828">{{ store.complaintStats.major }}</p>
            <p class="qa-stat-note">Requires Attention</p>
          </v-card-text>
        </v-card>
      </section>

      <QualityAuditSplitPane>
        <template #list>
          <v-card class="qa-card" variant="outlined">
            <v-card-title class="qa-card-title">Complaint List</v-card-title>
            <v-card-text>
              <v-list density="compact" nav>
                <v-list-item
                  v-for="comp in store.complaints"
                  :key="comp.id"
                  :active="comp.id === store.selectedComplaintId"
                  rounded="lg"
                  @click="store.selectedComplaintId = comp.id"
                >
                  <template #prepend>
                    <v-icon :color="comp.status === 'Closed' ? 'success' : 'warning'" :icon="comp.status === 'Closed' ? 'mdi-check-circle' : 'mdi-alert-circle'" size="small" />
                  </template>
                  <v-list-item-title class="qa-list-title">{{ comp.customer }}</v-list-item-title>
                  <v-list-item-subtitle class="qa-list-sub">
                    {{ comp.code }} · {{ comp.severity }}
                  </v-list-item-subtitle>
                  <template #append>
                    <v-chip :color="comp.status === 'Closed' ? 'success' : 'warning'" size="x-small" variant="tonal">
                      {{ comp.status }}
                    </v-chip>
                  </template>
                </v-list-item>
              </v-list>
            </v-card-text>
          </v-card>
        </template>

        <v-card v-if="store.selectedComplaint" class="qa-card" variant="outlined">
          <v-card-title class="qa-card-title">
            <div class="qa-card-title-row">
              <span>{{ store.selectedComplaint.customer }}</span>
              <div class="qa-card-badges">
                <v-chip :color="store.selectedComplaint.severity === 'Major' ? 'error' : store.selectedComplaint.severity === 'Minor' ? 'warning' : 'info'" variant="tonal">
                  {{ store.selectedComplaint.severity }}
                </v-chip>
                <v-chip :color="store.selectedComplaint.status === 'Closed' ? 'success' : 'warning'" variant="tonal">
                  {{ store.selectedComplaint.status }}
                </v-chip>
              </div>
            </div>
          </v-card-title>
          <v-card-text>
            <div class="qa-detail-grid">
              <div>
                <p class="qa-field-k">Complaint Code</p>
                <p class="qa-field-v">{{ store.selectedComplaint.code }}</p>
              </div>
              <div>
                <p class="qa-field-k">Product</p>
                <p class="qa-field-v">{{ store.selectedComplaint.product }}</p>
              </div>
              <div>
                <p class="qa-field-k">Batch</p>
                <p class="qa-field-v">{{ store.selectedComplaint.lot }}</p>
              </div>
              <div>
                <p class="qa-field-k">Category</p>
                <p class="qa-field-v">{{ store.selectedComplaint.category }}</p>
              </div>
              <div>
                <p class="qa-field-k">Received At</p>
                <p class="qa-field-v">{{ store.selectedComplaint.receivedAt }}</p>
              </div>
              <div>
                <p class="qa-field-k">Handler</p>
                <p class="qa-field-v">{{ store.selectedComplaint.handler }}</p>
              </div>
              <div>
                <p class="qa-field-k">Due Date</p>
                <p class="qa-field-v">{{ store.selectedComplaint.dueDate }}</p>
              </div>
              <div>
                <p class="qa-field-k">Related NC</p>
                <p class="qa-field-v">{{ store.selectedComplaint.ncId }}</p>
              </div>
            </div>

            <h3 class="qa-section-title">Complaint Description</h3>
            <p class="qa-desc-text">{{ store.selectedComplaint.description }}</p>

            <h3 class="qa-section-title">Processing Timeline</h3>
            <v-timeline density="compact">
              <v-timeline-item
                v-for="(item, index) in store.selectedComplaint.timeline"
                :key="index"
                dot-color="primary"
                size="small"
              >
                <div>
                  <strong>{{ item.title }}</strong>
                  <div class="qa-timeline-sub">{{ item.time }}</div>
                  <div>{{ item.note }}</div>
                </div>
              </v-timeline-item>
            </v-timeline>
          </v-card-text>
        </v-card>
      </QualityAuditSplitPane>
    </div>
  </QualityAuditShell>
</template>

<script setup>
  import QualityAuditShell from '@/apps/quality-audit/components/QualityAuditShell.vue'
  import QualityAuditSplitPane from '@/apps/quality-audit/components/QualityAuditSplitPane.vue'
  import { useQualityAuditStore } from '@/apps/quality-audit/stores/qualityAudit'

  const store = useQualityAuditStore()
</script>

<style scoped>
.qa-page {
  display: grid;
  gap: 18px;
}

.qa-head {
  padding: 16px;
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

.qa-card-title {
  font-weight: 850;
  letter-spacing: -0.02em;
}

.qa-card-title-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
}

.qa-card-badges {
  display: flex;
  gap: 8px;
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
  color: rgba(10, 31, 55, 0.92);
}

.qa-stat-note {
  margin: 6px 0 0;
  color: rgba(10, 31, 55, 0.74);
}

.qa-list-title {
  font-weight: 700;
}

.qa-list-sub {
  color: rgba(10, 31, 55, 0.72);
}

.qa-detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-bottom: 20px;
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

.qa-section-title {
  margin: 20px 0 12px;
  font-size: 1rem;
  color: rgba(10, 31, 55, 0.9);
  font-weight: 700;
}

.qa-desc-text {
  margin: 12px 0;
  padding: 12px;
  background: rgba(12, 67, 130, 0.04);
  border-radius: 8px;
  line-height: 1.6;
}

.qa-timeline-sub {
  font-size: 0.75rem;
  color: rgba(10, 31, 55, 0.6);
  margin: 4px 0;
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
}
</style>
