<template>
  <article class="logistics-timeline" :class="{ 'is-abnormal': isAbnormal }">
    <header class="timeline-header">
      <div class="timeline-header-left">
        <span class="status-badge" :class="`status-${status}`">{{ statusLabel }}</span>
        <span class="carrier-name">{{ carrier }}</span>
      </div>
      <button class="copy-btn" :title="copied ? 'Copied' : 'Copy tracking number'" @click="copyTrackingNo">
        {{ copied ? '&#10003; Copied' : '&#128203; Copy' }}
      </button>
    </header>

    <div class="tracking-number">{{ trackingNo }}</div>

    <ol class="timeline-list">
      <li
        v-for="(event, idx) in events"
        :key="idx"
        class="timeline-item"
        :class="{ active: idx === 0, abnormal: event.status === 'Abnormal' || event.status === 'Timeout' }"
      >
        <span class="timeline-dot" />
        <div class="timeline-content">
          <div class="timeline-top">
            <strong>{{ event.status }}</strong>
            <span class="timeline-time">{{ event.time }}</span>
          </div>
          <p class="timeline-desc">{{ event.desc }}</p>
        </div>
      </li>
    </ol>
  </article>
</template>

<script setup>
  import { ref } from 'vue'

  const props = defineProps({
    events: { type: Array, default: () => [] },
    carrier: { type: String, default: '' },
    trackingNo: { type: String, default: '' },
    status: { type: String, default: '' },
    statusLabel: { type: String, default: '' },
  })

  const copied = ref(false)

  const isAbnormal = computed(() => props.status === 'ABNORMAL' || props.status === 'TIMEOUT')

  function copyTrackingNo () {
    if (!props.trackingNo) return
    navigator.clipboard.writeText(props.trackingNo).then(() => {
      copied.value = true
      setTimeout(() => {
        copied.value = false
      }, 1800)
    })
  }
</script>

<style scoped>
.logistics-timeline {
  border: 1px solid rgba(23, 50, 75, 0.12);
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.92);
  box-shadow: 0 16px 36px rgba(23, 50, 75, 0.07);
  padding: 18px 20px;
  transition: all 0.2s;
}

.logistics-timeline.is-abnormal {
  border-color: rgba(206, 74, 89, 0.3);
  background: linear-gradient(135deg, rgba(206, 74, 89, 0.05), rgba(255, 255, 255, 0.92));
}

.logistics-timeline:hover {
  box-shadow: 0 20px 44px rgba(23, 50, 75, 0.1);
}

.timeline-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.timeline-header-left {
  display: flex;
  align-items: center;
  gap: 10px;
}

.status-badge {
  padding: 3px 10px;
  border-radius: 6px;
  font-size: 11px;
  font-weight: 600;
}

.status-IN_TRANSIT {
  background: rgba(42, 111, 210, 0.12);
  color: #2a6fd2;
}

.status-SIGNED {
  background: rgba(76, 175, 80, 0.12);
  color: #388e3c;
}

.status-ABNORMAL {
  background: rgba(206, 74, 89, 0.12);
  color: #ce4a59;
}

.status-TIMEOUT {
  background: rgba(255, 152, 0, 0.12);
  color: #f57c00;
}

.carrier-name {
  font-size: 13px;
  font-weight: 600;
  color: #17324b;
}

.copy-btn {
  padding: 5px 10px;
  border-radius: 8px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  background: rgba(255, 255, 255, 0.8);
  font-size: 12px;
  color: #17324b;
  cursor: pointer;
  transition: all 0.15s;
}

.copy-btn:hover {
  background: rgba(42, 111, 210, 0.08);
  border-color: rgba(42, 111, 210, 0.3);
}

.tracking-number {
  font-family: 'SF Mono', 'Menlo', 'Monaco', 'Courier New', monospace;
  font-size: 13px;
  color: #2a6fd2;
  background: rgba(42, 111, 210, 0.06);
  padding: 6px 10px;
  border-radius: 8px;
  margin-bottom: 14px;
  letter-spacing: 0.05em;
}

.timeline-list {
  list-style: none;
  margin: 0;
  padding: 0;
  position: relative;
}

.timeline-item {
  display: flex;
  gap: 12px;
  padding: 10px 0;
  position: relative;
}

.timeline-item:not(:last-child)::after {
  content: '';
  position: absolute;
  left: 5px;
  top: 30px;
  bottom: -10px;
  width: 2px;
  background: rgba(23, 50, 75, 0.1);
}

.timeline-item.active:not(:last-child)::after {
  background: linear-gradient(180deg, #2a6fd2, rgba(42, 111, 210, 0.2));
}

.timeline-item.abnormal:not(:last-child)::after {
  background: linear-gradient(180deg, #ce4a59, rgba(206, 74, 89, 0.2));
}

.timeline-dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: rgba(23, 50, 75, 0.15);
  flex-shrink: 0;
  margin-top: 4px;
  position: relative;
  z-index: 1;
}

.timeline-item.active .timeline-dot {
  background: #2a6fd2;
  box-shadow: 0 0 0 3px rgba(42, 111, 210, 0.2);
}

.timeline-item.abnormal .timeline-dot {
  background: #ce4a59;
  box-shadow: 0 0 0 3px rgba(206, 74, 89, 0.2);
}

.timeline-content {
  flex: 1;
  min-width: 0;
}

.timeline-top {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
  flex-wrap: wrap;
}

.timeline-top strong {
  font-size: 14px;
  color: #17324b;
}

.timeline-item.active .timeline-top strong {
  color: #2a6fd2;
}

.timeline-item.abnormal .timeline-top strong {
  color: #ce4a59;
}

.timeline-time {
  font-size: 11px;
  color: #6b8092;
  white-space: nowrap;
}

.timeline-desc {
  margin: 4px 0 0;
  font-size: 13px;
  color: #587086;
  line-height: 1.45;
}

.timeline-item.active .timeline-desc {
  color: #4a6a84;
}

@media (max-width: 760px) {
  .logistics-timeline {
    padding: 14px 16px;
  }
  .timeline-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }
  .timeline-top {
    flex-direction: column;
    gap: 2px;
  }
}
</style>
