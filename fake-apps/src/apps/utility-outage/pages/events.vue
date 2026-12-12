<template>
  <UtilityOutageShell title="Events Timeline">
    <v-row class="mt-2" dense>
      <v-col cols="12" md="8">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Action Feed
            <span class="sub">Last 12 recorded actions</span>
          </v-card-title>
          <v-card-text>
            <div v-if="store.actionFeed.length > 0" class="feed">
              <div v-for="it in store.actionFeed" :key="it.id" class="feed-item">
                <div class="feed-top">
                  <div class="feed-title">{{ it.title }}</div>
                  <div class="feed-time">{{ it.time }}</div>
                </div>
                <div class="feed-detail">{{ it.detail }}</div>
              </div>
            </div>
            <div v-else class="empty">No operation records yet.</div>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" md="4">
        <v-card class="uo-card" rounded="xl">
          <v-card-title class="uo-title">
            Current Work Order
            <span class="sub">Selected ticket context</span>
          </v-card-title>
          <v-card-text v-if="store.selectedTicket">
            <div class="ticket">
              <div class="id mono">{{ store.selectedTicket.id }}</div>
              <div class="ttl">{{ store.selectedTicket.title }}</div>
              <div class="meta">
                <span class="pill">{{ store.selectedTicket.status }}</span>
                <span class="pill">{{ store.selectedTicket.severity }}</span>
              </div>
            </div>
            <div v-if="store.selectedTicket?.timeline?.length" class="timeline">
              <div class="timeline-label">Timeline Entries</div>
              <div v-for="(it, idx) in store.selectedTicket.timeline" :key="idx" class="node">
                <div class="time mono">{{ it.time }}</div>
                <div class="act">{{ it.action }}</div>
                <div class="det muted">{{ it.detail }}</div>
              </div>
            </div>
          </v-card-text>
          <v-card-text v-else class="empty">No work order selected.</v-card-text>
        </v-card>
      </v-col>
    </v-row>
  </UtilityOutageShell>
</template>

<script setup>
  import { onMounted } from 'vue'
  import UtilityOutageShell from '@/apps/utility-outage/components/UtilityOutageShell.vue'
  import { useUtilityOutageStore } from '@/apps/utility-outage/stores/utilityOutage'

  const store = useUtilityOutageStore()
  store.bootstrap()

  onMounted(() => {
    store.viewEvents()
  })
</script>

<style scoped>
.uo-card {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(8, 12, 22, 0.66);
  backdrop-filter: blur(10px);
}

.uo-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-weight: 950;
  letter-spacing: -0.02em;
}

.sub {
  color: rgba(226, 232, 240, 0.72);
  font-weight: 650;
  font-size: 0.85rem;
}

.feed {
  display: grid;
  gap: 10px;
}

.feed-item {
  border-radius: 16px;
  padding: 10px 12px;
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.45);
}

.feed-top {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  align-items: baseline;
}

.feed-title {
  font-weight: 900;
}

.feed-time {
  color: rgba(226, 232, 240, 0.55);
  font-size: 0.78rem;
  font-weight: 650;
}

.feed-detail {
  margin-top: 6px;
  color: rgba(226, 232, 240, 0.72);
  font-size: 0.86rem;
  font-weight: 650;
  line-height: 1.45;
}

.ticket .id {
  font-size: 1.05rem;
}

.ticket .ttl {
  margin-top: 6px;
  font-weight: 950;
  letter-spacing: -0.02em;
  font-size: 1.1rem;
}

.meta {
  margin-top: 10px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.pill {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(10, 18, 33, 0.45);
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 0.78rem;
  font-weight: 800;
  color: rgba(226, 232, 240, 0.8);
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  font-weight: 850;
}

.muted { color: rgba(226, 232, 240, 0.72); }

.timeline {
  margin-top: 16px;
}

.timeline-label {
  font-weight: 900;
  margin-bottom: 10px;
}

.timeline .node {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  padding: 10px 12px;
  background: rgba(10, 18, 33, 0.45);
  margin-bottom: 8px;
}

.timeline .time {
  font-size: 0.82rem;
}

.act {
  margin-top: 6px;
  font-weight: 900;
}

.det {
  margin-top: 4px;
  font-size: 0.84rem;
  line-height: 1.45;
}

.empty {
  color: rgba(226, 232, 240, 0.6);
  font-size: 0.86rem;
  font-weight: 650;
  padding: 10px 2px;
}
</style>
