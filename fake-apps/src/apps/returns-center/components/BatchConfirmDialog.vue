<template>
  <div class="batch-confirm-overlay" @click.self="$emit('cancel')">
    <div class="batch-confirm-dialog">
      <h3>{{ dialogTitle }}</h3>
      <div class="confirm-summary">
        <div class="summary-row">
          <span>Items</span>
          <strong>{{ selectedCount }} orders</strong>
        </div>
        <div class="summary-row">
          <span>Total Amount</span>
          <strong class="amount-highlight">&#165;{{ totalAmount }}</strong>
        </div>
      </div>

      <div v-if="actionType === 'reject'" class="reject-select">
        <p class="reject-hint">Select rejection reason (optional)</p>
        <div class="reason-options">
          <label
            v-for="reason in rejectReasons"
            :key="reason"
            class="reason-item"
            :class="{ selected: selectedReason === reason }"
          >
            <input v-model="selectedReason" name="batch-reject-reason" type="radio" :value="reason">
            <span>{{ reason }}</span>
          </label>
        </div>
      </div>

      <p v-else class="confirm-warning">This action cannot be undone. Are you sure you want to continue?</p>

      <div class="confirm-actions">
        <button class="cancel-btn" @click="$emit('cancel')">Cancel</button>
        <button class="confirm-btn" :class="actionType" @click="handleConfirm">Confirm</button>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed, ref } from 'vue'

  const props = defineProps({
    actionType: {
      type: String,
      required: true,
    },
    selectedCount: {
      type: Number,
      required: true,
    },
    totalAmount: {
      type: Number,
      required: true,
    },
    rejectReasons: {
      type: Array,
      default: () => [],
    },
  })

  const emit = defineEmits(['confirm', 'cancel'])

  const selectedReason = ref('')

  const dialogTitle = computed(() => {
    switch (props.actionType) {
      case 'approve': { return 'Batch Approve Return'
      }
      case 'reject': { return 'Batch Reject Application'
      }
      case 'refund': { return 'Batch Confirm Refund'
      }
      default: { return 'Confirm Action'
      }
    }
  })

  function handleConfirm () {
    emit('confirm', selectedReason.value)
  }
</script>

<style scoped>
.batch-confirm-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 200;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(0, 0, 0, 0.45);
  animation: fadeIn 0.2s;
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.batch-confirm-dialog {
  background: #fff;
  border-radius: 20px;
  padding: 28px;
  width: 440px;
  max-width: 90vw;
  box-shadow: 0 24px 64px rgba(0, 0, 0, 0.22);
  animation: popIn 0.25s cubic-bezier(0.34, 1.56, 0.64, 1);
}

@keyframes popIn {
  from { opacity: 0; transform: scale(0.95) translateY(10px); }
  to { opacity: 1; transform: scale(1) translateY(0); }
}

.batch-confirm-dialog h3 {
  margin: 0 0 16px;
  font-size: 18px;
  color: #17324b;
}

.confirm-summary {
  background: rgba(23, 50, 75, 0.04);
  border-radius: 12px;
  padding: 14px;
  margin-bottom: 16px;
}

.summary-row {
  display: flex;
  justify-content: space-between;
  padding: 6px 0;
  font-size: 14px;
}

.summary-row span {
  color: #5f7488;
}

.amount-highlight {
  color: #ce4a59;
  font-size: 16px;
}

.reject-select {
  margin-bottom: 16px;
}

.reject-hint {
  margin: 0 0 10px;
  font-size: 13px;
  color: #6b8092;
}

.reason-options {
  display: grid;
  gap: 6px;
  max-height: 180px;
  overflow-y: auto;
}

.reason-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border-radius: 10px;
  border: 2px solid rgba(23, 50, 75, 0.1);
  cursor: pointer;
  transition: all 0.15s;
  font-size: 13px;
}

.reason-item:hover {
  border-color: rgba(206, 74, 89, 0.3);
}

.reason-item.selected {
  border-color: #ce4a59;
  background: rgba(206, 74, 89, 0.06);
}

.reason-item input {
  display: none;
}

.confirm-warning {
  margin: 0 0 20px;
  color: #f57c00;
  font-size: 14px;
  font-weight: 600;
}

.confirm-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
}

.cancel-btn {
  padding: 10px 22px;
  border-radius: 10px;
  border: 1px solid rgba(23, 50, 75, 0.16);
  background: #fff;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  color: #17324b;
}

.confirm-btn {
  padding: 10px 22px;
  border-radius: 10px;
  border: none;
  font-size: 14px;
  font-weight: 700;
  cursor: pointer;
  color: #fff;
}

.confirm-btn.approve {
  background: linear-gradient(135deg, #2a6fd2, #4da2f0);
}

.confirm-btn.reject {
  background: linear-gradient(135deg, #ce4a59, #e57373);
}

.confirm-btn.refund {
  background: linear-gradient(135deg, #388e3c, #66bb6a);
}
</style>
