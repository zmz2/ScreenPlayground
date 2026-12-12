<template>
  <div class="batch-action-bar">
    <div class="batch-info">
      <span class="batch-count">{{ selectedCount }} orders selected</span>
      <span class="batch-amount">Total &#165;{{ totalAmount }}</span>
      <button class="clear-btn" @click="$emit('clearSelection')">Clear Selection</button>
    </div>
    <div class="batch-actions">
      <button
        v-if="hasReview"
        class="batch-btn approve-btn"
        @click="$emit('batch-approve')"
      >
        &#10003; Batch Approve
      </button>
      <button
        v-if="hasReview"
        class="batch-btn reject-btn"
        @click="$emit('batch-reject')"
      >
        &#10007; Batch Reject
      </button>
      <button
        v-if="hasRefund"
        class="batch-btn refund-btn"
        @click="$emit('batch-refund')"
      >
        &#128178; Batch Refund
      </button>
      <button
        class="batch-btn export-btn"
        @click="$emit('batch-export')"
      >
        &#128196; Batch Export
      </button>
    </div>
  </div>
</template>

<script setup>
  defineProps({
    selectedCount: {
      type: Number,
      required: true,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    hasReview: {
      type: Boolean,
      default: false,
    },
    hasRefund: {
      type: Boolean,
      default: false,
    },
  })

  defineEmits(['batch-approve', 'batch-reject', 'batch-refund', 'batch-export', 'clear-selection'])
</script>

<style scoped>
.batch-action-bar {
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  z-index: 50;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 16px;
  padding: 12px 24px;
  background: rgba(255, 255, 255, 0.96);
  border-top: 1px solid rgba(23, 50, 75, 0.12);
  box-shadow: 0 -4px 20px rgba(23, 50, 75, 0.08);
  animation: slideUp 0.25s ease-out;
}

@keyframes slideUp {
  from { transform: translateY(100%); }
  to { transform: translateY(0); }
}

.batch-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.batch-count {
  font-size: 15px;
  font-weight: 700;
  color: #17324b;
}

.batch-amount {
  font-size: 14px;
  color: #2a6fd2;
  font-weight: 600;
}

.clear-btn {
  padding: 6px 12px;
  border-radius: 8px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  background: transparent;
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  color: #5f7488;
  transition: all 0.15s;
}

.clear-btn:hover {
  background: rgba(23, 50, 75, 0.06);
}

.batch-actions {
  display: flex;
  gap: 8px;
}

.batch-btn {
  padding: 10px 18px;
  border-radius: 10px;
  border: none;
  font-size: 13px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.15s;
}

.batch-btn:hover {
  transform: translateY(-1px);
}

.approve-btn {
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
  color: #fff;
}

.reject-btn {
  background: rgba(206, 74, 89, 0.12);
  color: #ce4a59;
}

.refund-btn {
  background: linear-gradient(135deg, #388e3c, #66bb6a);
  color: #fff;
}

.export-btn {
  background: rgba(23, 50, 75, 0.08);
  color: #17324b;
}

@media (max-width: 760px) {
  .batch-action-bar {
    flex-direction: column;
    padding: 12px 16px;
    gap: 10px;
  }
  .batch-actions {
    width: 100%;
    justify-content: center;
    flex-wrap: wrap;
  }
  .batch-btn {
    padding: 8px 14px;
    font-size: 12px;
  }
}
</style>
