<template>
  <aside class="summary-panel" data-testid="seat-order-summary">
    <div class="summary-head">
      <div>
        <h3>Order Summary</h3>
        <p>{{ show?.title || 'No movie selected' }} · {{ showtime?.time || 'No showtime' }}</p>
      </div>
      <span class="tag">{{ holdRemainingSec > 0 ? `${holdRemainingSec}s` : 'No lock' }}</span>
    </div>

    <div class="summary-block">
      <label>
        Selected Seats
        <span class="label-hint">Click seat map to select</span>
      </label>
      <p class="summary-value">{{ seatText }}</p>
    </div>
    <div class="summary-block">
      <label>
        Snacks & Drinks
        <span class="label-hint">Popcorn, drinks, etc.</span>
      </label>
      <p class="summary-value">{{ snackText }}</p>
    </div>
    <div class="summary-block">
      <label>
        Bundle
        <span class="label-hint">Better value</span>
      </label>
      <p class="summary-value">{{ bundle?.name || 'Not selected' }}</p>
    </div>

    <CouponInput :code="coupon" :valid="couponValid" @apply="$emit('apply-coupon', $event)" />

    <div class="price-list">
      <div><span>Seats</span><b>¥{{ totals.seatTotal }}</b></div>
      <div><span>Snacks</span><b>¥{{ totals.snackTotal }}</b></div>
      <div><span>Bundle</span><b>¥{{ totals.bundleFee || 0 }}</b></div>
      <div><span>Discount</span><b>-¥{{ totals.discount }}</b></div>
      <div class="total"><span>Total</span><strong>¥{{ totals.total }}</strong></div>
    </div>

    <button
      class="checkout-btn"
      data-testid="seat-go-checkout"
      :disabled="seats.length === 0 || !showtime || holdRemainingSec <= 0"
      type="button"
      @click="$emit('checkout')"
    >
      {{ holdRemainingSec <= 0 ? 'Lock expired, please reselect' : 'Go to Checkout' }}
    </button>
    <p v-if="holdRemainingSec <= 0 && seats.length > 0" class="expired-tip">Seat lock expired, please return to reselect</p>
  </aside>
</template>

<script setup>
  import { computed } from 'vue'
  import CouponInput from './CouponInput.vue'

  const props = defineProps({
    show: Object,
    showtime: Object,
    seats: {
      type: Array,
      default: () => [],
    },
    snacks: {
      type: Array,
      default: () => [],
    },
    bundle: {
      type: Object,
      default: null,
    },
    totals: {
      type: Object,
      default: () => ({ seatTotal: 0, snackTotal: 0, bundleFee: 0, discount: 0, total: 0 }),
    },
    coupon: {
      type: String,
      default: '',
    },
    couponValid: {
      type: Boolean,
      default: null,
    },
    holdRemainingSec: {
      type: Number,
      default: 0,
    },
  })

  defineEmits(['checkout', 'apply-coupon'])

  const seatText = computed(() => props.seats.length > 0 ? props.seats.map(item => item.label).join(', ') : 'No seats')
  const snackText = computed(() => props.snacks.length > 0 ? props.snacks.map(item => `${item.name} x${item.qty}`).join(', ') : 'None added')
</script>

<style scoped>
.summary-panel {
  display: grid;
  gap: 16px;
  padding: 22px;
  border-radius: 26px;
  background: linear-gradient(180deg, rgba(45, 21, 20, 0.98), rgba(28, 15, 17, 0.95));
  border: 1px solid rgba(255, 221, 164, 0.14);
}

.summary-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
}

.summary-head h3 {
  margin: 0;
  color: #fff2dc;
  font-size: 22px;
}

.summary-head p,
.summary-block p,
.summary-block label,
.price-list span {
  margin: 0;
}

.summary-head p {
  font-size: 15px;
  color: rgba(255, 238, 217, 0.75);
}

.tag {
  padding: 8px 14px;
  border-radius: 999px;
  background: rgba(255, 241, 224, 0.1);
  color: #ffe0b7;
  font-size: 15px;
  font-weight: 600;
}

.summary-block {
  padding: 14px 16px;
  border-radius: 18px;
  background: rgba(255, 247, 232, 0.06);
}

.summary-block label {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin-bottom: 8px;
  font-size: 14px;
  color: rgba(255, 238, 217, 0.7);
}

.label-hint {
  font-size: 13px;
  color: rgba(255, 239, 220, 0.5);
  font-weight: 400;
}

.summary-value {
  font-size: 17px;
  color: #fff1d5;
  font-weight: 600;
}

.price-list {
  display: grid;
  gap: 12px;
}

.price-list div {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.price-list span {
  font-size: 15px;
  color: rgba(255, 238, 217, 0.7);
}

.price-list b {
  font-size: 16px;
  color: #fff1d5;
}

.total {
  padding-top: 12px;
  border-top: 1px solid rgba(255, 229, 187, 0.15);
}

.total strong {
  font-size: 26px;
  color: #ffd59b;
  font-weight: 700;
}

.checkout-btn {
  border: none;
  border-radius: 16px;
  padding: 16px 24px;
  font-size: 18px;
  font-weight: 700;
  color: #32160f;
  background: linear-gradient(135deg, #ffbe74, #db7040);
  cursor: pointer;
  min-height: 56px;
  margin-top: 4px;
}

.checkout-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.expired-tip {
  margin: 10px 0 0;
  color: #ff9a7a;
  font-size: 14px;
  text-align: center;
}
</style>
