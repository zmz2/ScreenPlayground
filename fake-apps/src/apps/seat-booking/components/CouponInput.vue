<template>
  <div class="coupon-box">
    <div class="coupon-text">
      <label for="seat-coupon-input">Coupon Code</label>
      <input
        id="seat-coupon-input"
        v-model="local"
        data-testid="seat-coupon-input"
        placeholder="MOVIE10 / VIP20"
        type="text"
      >
    </div>
    <button class="apply-btn" data-testid="seat-coupon-apply" type="button" @click="apply">Apply</button>
    <span v-if="valid === true" class="status success">Active</span>
    <span v-else-if="valid === false" class="status error">Invalid</span>
  </div>
</template>

<script setup>
  import { ref, watch } from 'vue'

  const props = defineProps({
    code: {
      type: String,
      default: '',
    },
    valid: {
      type: Boolean,
      default: null,
    },
  })

  const emit = defineEmits(['apply'])
  const local = ref(props.code)

  watch(
    () => props.code,
    value => {
      local.value = value
    },
  )

  function apply () {
    emit('apply', local.value)
  }
</script>

<style scoped>
.coupon-box {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto auto;
  gap: 10px;
  align-items: end;
}

.coupon-text {
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.coupon-text label {
  font-size: 12px;
  color: rgba(255, 240, 221, 0.68);
}

.coupon-text input {
  width: 100%;
  border-radius: 12px;
  border: 1px solid rgba(255, 221, 166, 0.18);
  background: rgba(255, 247, 232, 0.05);
  color: #fff4e1;
  padding: 12px;
}

.apply-btn {
  border: none;
  border-radius: 12px;
  padding: 11px 14px;
  background: rgba(255, 191, 116, 0.22);
  color: #fff0d5;
  font-weight: 600;
  cursor: pointer;
}

.status {
  align-self: center;
  font-size: 12px;
  font-weight: 600;
}

.success {
  color: #9ee6ae;
}

.error {
  color: #ff9f9f;
}

@media (max-width: 720px) {
  .coupon-box {
    grid-template-columns: 1fr;
  }
}
</style>
