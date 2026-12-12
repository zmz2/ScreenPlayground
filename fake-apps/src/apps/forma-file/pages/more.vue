<template>
  <FormaFileAppFrame active-tab="more">
    <section class="ops-hub" data-testid="alley-tab-more">
      <article class="card intro">
        <div class="intro-icon">
          <svg
            fill="none"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="2"
            viewBox="0 0 24 24"
          >
            <path d="M12 2L2 7l10 5 10-5-10-5z" />
            <path d="M2 17l10 5 10-5" />
            <path d="M2 12l10 5 10-5" />
          </svg>
        </div>
        <div>
          <h2>Operations Center</h2>
          <p>Data backup, settings and management</p>
        </div>
      </article>

      <div class="ops-grid">
        <article class="card lane" @click="openBackup">
          <div class="lane-icon">
            <svg
              fill="none"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              viewBox="0 0 24 24"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" x2="12" y1="15" y2="3" />
            </svg>
          </div>
          <div class="lane-content">
            <header>
              <h3>Data Backup</h3>
              <span>Exported {{ store.backupCount }} times</span>
            </header>
            <p>Securely export all data, can be restored anytime</p>
          </div>
          <div class="lane-arrow">
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 18l6-6-6-6" /></svg>
          </div>
        </article>

        <article class="card lane" @click="goRepairs">
          <div class="lane-icon warning">
            <svg
              fill="none"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              viewBox="0 0 24 24"
            >
              <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
            </svg>
          </div>
          <div class="lane-content">
            <header>
              <h3>Repair Orders</h3>
              <span v-if="store.pendingRepairs.length > 0" class="badge">{{ store.pendingRepairs.length }} Pending</span>
            </header>
            <p>Manage repair requests and track progress</p>
          </div>
          <div class="lane-arrow">
            <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M9 18l6-6-6-6" /></svg>
          </div>
        </article>
      </div>

      <article class="card stats">
        <h3>This Month Overview</h3>
        <div class="stats-grid">
          <div class="stat-item">
            <span class="stat-label">Total Properties</span>
            <strong class="stat-value">{{ store.propertyCards.length }}</strong>
          </div>
          <div class="stat-item">
            <span class="stat-label">Monthly Rent Collection</span>
            <strong class="stat-value income">{{ store.monthFinance.rate.toFixed(0) }}%</strong>
          </div>
          <div class="stat-item">
            <span class="stat-label">Pending Bills</span>
            <strong class="stat-value">{{ store.overdueBills.length }}</strong>
          </div>
          <div class="stat-item">
            <span class="stat-label">Monthly Expenses</span>
            <strong class="stat-value expense">{{ formatMoney(store.monthExpenseTotal) }}</strong>
          </div>
        </div>
      </article>
    </section>
  </FormaFileAppFrame>
</template>

<script setup>
  import { useRouter } from 'vue-router'
  import FormaFileAppFrame from '@/apps/forma-file/components/FormaFileAppFrame.vue'
  import { useFormaFileStore } from '@/apps/forma-file/stores/formaFile'
  import { formatMoney } from '@/apps/forma-file/utils/ui'

  const router = useRouter()
  const store = useFormaFileStore()

  function openBackup () {
    router.push('/apps/forma-file/backup')
  }

  function goRepairs () {
    router.push('/apps/forma-file/repairs')
  }
</script>

<style scoped>
.ops-hub {
  display: grid;
  gap: 14px;
}

.card {
  border: 1px solid #e2eaf0;
  border-radius: 18px;
  background: #ffffff;
  box-shadow:
    0 2px 8px rgba(15, 23, 42, 0.05),
    0 6px 16px rgba(15, 23, 42, 0.06),
    inset 0 1px 0 rgba(255, 255, 255, 0.9);
  transition: box-shadow 0.4s cubic-bezier(0.4, 0, 0.2, 1), transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

.card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 4px;
  background: linear-gradient(90deg, #0d9488, #14b8a6, #5eead4, #0d9488);
  background-size: 200% 100%;
  opacity: 0;
  transition: opacity 0.4s ease;
  animation: cardShimmer 4s ease-in-out infinite;
}

.card:hover {
  box-shadow:
    0 8px 16px rgba(15, 23, 42, 0.08),
    0 16px 36px rgba(15, 23, 42, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 0.95);
  transform: translateY(-3px);
}

.card:hover::before {
  opacity: 1;
}

@keyframes cardShimmer {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.intro {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 18px;
  background: linear-gradient(145deg, #f0fdfb 0%, #ecfeff 100%);
  border: 1px solid rgba(13, 148, 136, 0.15);
}

.intro-icon {
  width: 52px;
  height: 52px;
  border-radius: 14px;
  background: linear-gradient(135deg, #0d9488, #14b8a6);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 6px 16px rgba(13, 148, 136, 0.35);
}

.intro-icon svg {
  width: 26px;
  height: 26px;
  color: #ffffff;
}

.intro h2 {
  margin: 0;
  font-size: 20px;
  font-weight: 700;
  color: #1a2b3d;
  letter-spacing: -0.01em;
}

.intro p {
  margin: 5px 0 0;
  color: #4a5d73;
  font-size: 14px;
  line-height: 1.5;
}

.ops-grid {
  display: grid;
  gap: 12px;
}

.lane {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 16px 18px;
  cursor: pointer;
}

.lane-icon {
  width: 48px;
  height: 48px;
  border-radius: 14px;
  background: linear-gradient(135deg, #f0fdfb, #ecfeff);
  border: 1px solid rgba(13, 148, 136, 0.15);
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 4px 12px rgba(13, 148, 136, 0.1);
}

.lane-icon svg {
  width: 22px;
  height: 22px;
  color: #0d9488;
}

.lane-icon.warning {
  background: linear-gradient(135deg, #fffbeb, #fef3c7);
  border-color: rgba(217, 119, 6, 0.15);
}

.lane-icon.warning svg {
  color: #d97706;
}

.lane-content {
  flex: 1;
  min-width: 0;
}

.lane-content header {
  display: flex;
  align-items: center;
  gap: 10px;
}

.lane-content h3 {
  margin: 0;
  font-size: 16px;
  font-weight: 600;
  color: #1a2b3d;
}

.lane-content span {
  color: #64748b;
  font-size: 13px;
}

.badge {
  padding: 3px 10px;
  border-radius: 999px;
  background: #fef3c7;
  color: #92400e;
  font-size: 12px;
  font-weight: 600;
}

.lane-content p {
  margin: 4px 0 0;
  color: #5a6b7a;
  font-size: 13px;
  line-height: 1.5;
}

.lane-arrow {
  flex-shrink: 0;
  color: #94a3b8;
  transition: all 0.3s ease;
}

.lane-arrow svg {
  width: 20px;
  height: 20px;
}

.lane:hover .lane-arrow {
  color: #0d9488;
  transform: translateX(4px);
}

.stats {
  padding: 18px;
}

.stats h3 {
  margin: 0 0 14px;
  font-size: 15px;
  font-weight: 600;
  color: #3d4a5c;
}

.stats-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 12px;
}

.stat-item {
  display: flex;
  flex-direction: column;
  gap: 5px;
  padding: 12px 14px;
  background: #f8fafb;
  border-radius: 12px;
  border: 1px solid #e8edf2;
  transition: all 0.3s ease;
}

.stat-item:hover {
  background: linear-gradient(145deg, #f0fdfb, #ecfeff);
  border-color: #99f6e4;
  box-shadow: 0 4px 12px rgba(13, 148, 136, 0.08);
}

.stat-label {
  font-size: 11px;
  color: #64748b;
  font-weight: 500;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.stat-value {
  font-size: 24px;
  font-weight: 700;
  color: #1a2b3d;
  letter-spacing: -0.02em;
}

.stat-value.income {
  color: #059669;
}

.stat-value.expense {
  color: #dc2626;
}
</style>
