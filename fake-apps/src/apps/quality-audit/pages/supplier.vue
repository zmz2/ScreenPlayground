<template>
  <QualityAuditShell>
    <div class="qa-page">
      <header class="qa-head">
        <div>
          <p class="qa-kicker">Supplier Quality Management SQM</p>
          <h2 class="qa-h2">Supplier Performance Evaluation, Rating & SCAR Management</h2>
          <p class="qa-lede">Control quality at the source, monitor supplier performance in real-time, red-yellow-green warnings drive continuous improvement.</p>
        </div>
      </header>

      <section class="qa-kpis">
        <v-card class="qa-card" variant="outlined">
          <v-card-text>
            <p class="qa-stat-label">Total Suppliers</p>
            <p class="qa-stat-value">{{ store.supplierStats.total }}</p>
            <p class="qa-stat-note">Registered</p>
          </v-card-text>
        </v-card>
        <v-card class="qa-card" variant="outlined">
          <v-card-text>
            <p class="qa-stat-label">A-Rated Suppliers</p>
            <p class="qa-stat-value" style="color: #2e7d32">{{ store.supplierStats.aCount }}</p>
            <p class="qa-stat-note">Excellent Performance</p>
          </v-card-text>
        </v-card>
        <v-card class="qa-card" variant="outlined">
          <v-card-text>
            <p class="qa-stat-label">Average Score</p>
            <p class="qa-stat-value">{{ store.supplierStats.avgScore }}</p>
            <p class="qa-stat-note">Overall Score</p>
          </v-card-text>
        </v-card>
        <v-card class="qa-card" variant="outlined">
          <v-card-text>
            <p class="qa-stat-label">B/C-Rated Suppliers</p>
            <p class="qa-stat-value">{{ store.supplierStats.bCount + store.supplierStats.cCount }}</p>
            <p class="qa-stat-note">Need Improvement</p>
          </v-card-text>
        </v-card>
      </section>

      <QualityAuditSplitPane>
        <template #list>
          <v-card class="qa-card" variant="outlined">
            <v-card-title class="qa-card-title">Supplier List</v-card-title>
            <v-card-text>
              <v-list density="compact" nav>
                <v-list-item
                  v-for="sup in store.suppliers"
                  :key="sup.id"
                  :active="sup.id === store.selectedSupplierId"
                  rounded="lg"
                  @click="store.selectedSupplierId = sup.id"
                >
                  <template #prepend>
                    <v-avatar :color="sup.rating === 'A' ? 'success' : sup.rating === 'B' ? 'warning' : 'error'" size="32">
                      <span class="white--text">{{ sup.rating }}</span>
                    </v-avatar>
                  </template>
                  <v-list-item-title class="qa-list-title">{{ sup.name }}</v-list-item-title>
                  <v-list-item-subtitle class="qa-list-sub">
                    {{ sup.category }} · Score {{ sup.score }}
                  </v-list-item-subtitle>
                </v-list-item>
              </v-list>
            </v-card-text>
          </v-card>
        </template>

        <v-card v-if="store.selectedSupplier" class="qa-card" variant="outlined">
          <v-card-title class="qa-card-title">
            {{ store.selectedSupplier.name }}
            <v-spacer />
            <v-chip :color="store.selectedSupplier.rating === 'A' ? 'success' : store.selectedSupplier.rating === 'B' ? 'warning' : 'error'" variant="tonal">
              {{ store.selectedSupplier.rating }}-Level · {{ store.selectedSupplier.score }} pts
            </v-chip>
          </v-card-title>
          <v-card-text>
            <div class="qa-detail-grid">
              <div>
                <p class="qa-field-k">Supplier Code</p>
                <p class="qa-field-v">{{ store.selectedSupplier.code }}</p>
              </div>
              <div>
                <p class="qa-field-k">Category</p>
                <p class="qa-field-v">{{ store.selectedSupplier.category }}</p>
              </div>
              <div>
                <p class="qa-field-k">Contact</p>
                <p class="qa-field-v">{{ store.selectedSupplier.contact }}</p>
              </div>
              <div>
                <p class="qa-field-k">Phone</p>
                <p class="qa-field-v">{{ store.selectedSupplier.phone }}</p>
              </div>
            </div>

            <h3 class="qa-section-title">Performance Metrics (QCDS)</h3>
            <div class="qa-metrics">
              <div class="qa-metric-item">
                <div class="qa-metric-label">Quality</div>
                <div class="qa-metric-bar-bg">
                  <div class="qa-metric-bar-fill" :style="{ width: store.selectedSupplier.metrics.quality + '%', background: store.selectedSupplier.metrics.quality >= 90 ? '#2e7d32' : store.selectedSupplier.metrics.quality >= 80 ? '#ff9800' : '#c62828' }" />
                </div>
                <div class="qa-metric-value">{{ store.selectedSupplier.metrics.quality }}%</div>
              </div>
              <div class="qa-metric-item">
                <div class="qa-metric-label">Delivery</div>
                <div class="qa-metric-bar-bg">
                  <div class="qa-metric-bar-fill" :style="{ width: store.selectedSupplier.metrics.delivery + '%', background: store.selectedSupplier.metrics.delivery >= 90 ? '#2e7d32' : store.selectedSupplier.metrics.delivery >= 80 ? '#ff9800' : '#c62828' }" />
                </div>
                <div class="qa-metric-value">{{ store.selectedSupplier.metrics.delivery }}%</div>
              </div>
              <div class="qa-metric-item">
                <div class="qa-metric-label">Cost</div>
                <div class="qa-metric-bar-bg">
                  <div class="qa-metric-bar-fill" :style="{ width: store.selectedSupplier.metrics.cost + '%', background: store.selectedSupplier.metrics.cost >= 90 ? '#2e7d32' : store.selectedSupplier.metrics.cost >= 80 ? '#ff9800' : '#c62828' }" />
                </div>
                <div class="qa-metric-value">{{ store.selectedSupplier.metrics.cost }}%</div>
              </div>
              <div class="qa-metric-item">
                <div class="qa-metric-label">Service</div>
                <div class="qa-metric-bar-bg">
                  <div class="qa-metric-bar-fill" :style="{ width: store.selectedSupplier.metrics.service + '%', background: store.selectedSupplier.metrics.service >= 90 ? '#2e7d32' : store.selectedSupplier.metrics.service >= 80 ? '#ff9800' : '#c62828' }" />
                </div>
                <div class="qa-metric-value">{{ store.selectedSupplier.metrics.service }}%</div>
              </div>
            </div>

            <h3 class="qa-section-title">Recent Activity History</h3>
            <v-timeline density="compact">
              <v-timeline-item
                v-for="(item, index) in store.selectedSupplier.history"
                :key="index"
                :dot-color="item.result === 'Passed' || item.result === 'Pass' ? 'success' : item.result === 'Failed' ? 'error' : 'warning'"
                size="small"
              >
                <div>
                  <strong>{{ item.event }}</strong>
                  <div class="qa-timeline-sub">{{ item.date }}</div>
                  <div>{{ item.detail }}</div>
                  <v-chip class="mt-1" :color="item.result === 'Passed' || item.result === 'Pass' ? 'success' : item.result === 'Failed' ? 'error' : 'warning'" size="x-small" variant="tonal">{{ item.result }}</v-chip>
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

.qa-metrics {
  display: grid;
  gap: 12px;
}

.qa-metric-item {
  display: grid;
  grid-template-columns: 80px 1fr 50px;
  align-items: center;
  gap: 12px;
}

.qa-metric-label {
  font-size: 0.86rem;
  color: rgba(10, 31, 55, 0.72);
}

.qa-metric-bar-bg {
  height: 8px;
  background: rgba(12, 67, 130, 0.12);
  border-radius: 4px;
  overflow: hidden;
}

.qa-metric-bar-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.3s ease;
}

.qa-metric-value {
  font-weight: 700;
  text-align: right;
  font-size: 0.9rem;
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
