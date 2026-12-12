<template>
  <div class="checkout-page" data-testid="takeout-checkout-root" :style="store.pageVars">
    <section class="checkout-shell">
      <header class="checkout-header">
        <div>
          <button class="back-link" data-testid="takeout-checkout-back-merchant" type="button" @click="goMerchant">← Back to Menu</button>
          <p class="eyebrow">Confirm Order</p>
          <h1>Confirm This Order</h1>
          <p class="lead">Confirm address, delivery method, discounts, and notes before submitting.</p>
        </div>
        <div class="header-actions">
          <button class="ghost-btn" data-testid="takeout-checkout-save-snapshot" type="button" @click="saveSnapshot">Save Current Selection</button>
          <button class="ghost-btn" data-testid="takeout-checkout-go-home" type="button" @click="goHome">Back to Home</button>
        </div>
      </header>

      <div v-if="!store.cartItemCount" class="empty-card large">
        Your cart is empty. Go back to the menu to add items before checking out.
        <div class="empty-actions">
          <button class="primary-btn" type="button" @click="goMerchant">Back to Menu</button>
          <button class="ghost-btn" type="button" @click="goHome">Back to Home</button>
        </div>
      </div>

      <div v-else class="checkout-grid">
        <section class="form-column">
          <article class="form-card">
            <div class="section-head">
              <div>
                <p class="section-kicker">Delivery Address</p>
                <h2>Changing address will update delivery fee and ETA</h2>
              </div>
            </div>
            <div class="card-grid">
              <button
                v-for="address in store.addresses"
                :key="address.id"
                class="select-card"
                :class="{ active: store.selectedAddressId === address.id }"
                :data-testid="`takeout-address-${address.id}`"
                type="button"
                @click="store.selectAddress(address.id)"
              >
                <strong>{{ address.label }}</strong>
                <p>{{ address.detail }}</p>
                <small>Extra {{ address.deliveryFeeDelta }}  fee · ETA offset {{ address.etaBias }} min</small>
              </button>
              <button class="add-card" data-testid="takeout-new-address-btn" type="button" @click="showNewAddressDialog = true">
                <span>+</span>
                <span>Add New Address</span>
              </button>
            </div>
          </article>

          <article class="form-card">
            <div class="section-head">
              <div>
                <p class="section-kicker">Delivery Method</p>
                <h2>Deliver ASAP or Schedule</h2>
              </div>
            </div>
            <div class="mode-row">
              <button
                class="mode-pill"
                :class="{ active: store.deliveryMode === 'now' }"
                data-testid="takeout-delivery-now"
                type="button"
                @click="store.setDeliveryMode('now')"
              >
                ASAP
              </button>
              <button
                class="mode-pill"
                :class="{ active: store.deliveryMode === 'reserve' }"
                data-testid="takeout-delivery-reserve"
                type="button"
                @click="store.setDeliveryMode('reserve')"
              >
                Schedule
              </button>
              <span class="reserve-note">{{ store.deliveryMode === 'reserve' ? store.reserveSlot || 'Closest available slot will be selected' : 'Currently dispatching fastest rider' }}</span>
            </div>
          </article>

          <article class="form-card">
            <div class="section-head">
              <div>
                <p class="section-kicker">Discounts & Notes</p>
                <h2>Confirm discounts and notes before checkout</h2>
              </div>
            </div>
            <div class="card-grid">
              <button
                v-for="coupon in store.availableCoupons"
                :key="coupon.id"
                class="select-card"
                :class="{ active: store.selectedCouponId === coupon.id }"
                :data-testid="`takeout-coupon-${coupon.id}`"
                type="button"
                @click="toggleCoupon(coupon.id)"
              >
                <strong>{{ coupon.title || coupon.name }}</strong>
                <p>{{ coupon.description }}</p>
                <small>Min {{ coupon.threshold }}  off {{ coupon.discount }} · {{ coupon.expiresLine }}</small>
              </button>
            </div>
            <label class="remark-box">
              <span>Rider Notes</span>
              <textarea placeholder="e.g. Call first when arriving, or leave at reception." :value="store.remark" @input="store.setRemark($event.target.value)" />
            </label>
          </article>

          <article class="form-card">
            <div class="section-head">
              <div>
                <p class="section-kicker">Payment Method</p>
                <h2>Select Your Payment Preference</h2>
              </div>
            </div>
            <div class="payment-grid">
              <button
                v-for="method in paymentMethods"
                :key="method.id"
                class="select-card"
                :class="{ active: selectedPayment === method.id }"
                data-testid="takeout-payment-method"
                type="button"
                @click="selectedPayment = method.id"
              >
                <span class="payment-icon">{{ method.icon }}</span>
                <div>
                  <strong>{{ method.name }}</strong>
                  <p>{{ method.desc }}</p>
                </div>
                <span v-if="selectedPayment === method.id" class="check-mark">✓</span>
              </button>
            </div>
          </article>
        </section>

        <aside class="summary-column">
          <article class="summary-card">
            <div class="section-head compact">
              <div>
                <p class="section-kicker">Order Summary</p>
                <h3>{{ selectedMerchant?.name }}</h3>
              </div>
              <span class="eta-chip" data-testid="takeout-checkout-eta">{{ store.cartSummary.etaText }}</span>
            </div>
            <div class="line-items">
              <article v-for="item in store.cartItems" :key="item.key" class="line-item">
                <div>
                  <strong>{{ item.name }}</strong>
                  <p>{{ item.spec }} · x{{ item.qty }}</p>
                </div>
                <span>¥{{ (item.price * item.qty).toFixed(2) }}</span>
              </article>
            </div>
            <div class="price-box">
              <div><span>Subtotal</span><strong>¥{{ store.cartSummary.subtotal.toFixed(2) }}</strong></div>
              <div><span>Package Fee</span><strong>¥{{ store.cartSummary.packageFee.toFixed(2) }}</strong></div>
              <div><span>Delivery Fee</span><strong>¥{{ store.cartSummary.deliveryFee.toFixed(2) }}</strong></div>
              <div><span>Merchant Discount</span><strong>-¥{{ store.cartSummary.promotionDiscount.toFixed(2) }}</strong></div>
              <div><span>Coupon Discount</span><strong>-¥{{ store.cartSummary.couponDiscount.toFixed(2) }}</strong></div>
            </div>
            <div class="summary-footer">
              <div>
                <p>Total Due</p>
                <strong data-testid="takeout-checkout-total">¥{{ store.cartSummary.total.toFixed(2) }}</strong>
              </div>
              <button
                class="primary-btn"
                data-testid="takeout-submit-order"
                :disabled="!store.cartReady"
                type="button"
                @click="submitOrder"
              >Submit Order</button>
            </div>
          </article>
        </aside>
      </div>

      <div v-if="showNewAddressDialog" class="dialog-overlay" @click.self="closeNewAddressDialog">
        <div class="dialog-card">
          <h2>Add Delivery Address</h2>
          <label class="input-group">
            <span>Address Label</span>
            <input v-model="newAddress.label" placeholder="Enter address label" type="text">
          </label>
          <label class="input-group">
            <span>Full Address</span>
            <input v-model="newAddress.detail" placeholder="Enter full address" type="text">
          </label>
          <label class="input-group">
            <span>Contact Name</span>
            <input v-model="newAddress.contact" placeholder="Enter contact name" type="text">
            <span v-if="errors.contact" class="error-text">{{ errors.contact }}</span>
          </label>
          <label class="input-group">
            <span>Phone</span>
            <input v-model="newAddress.phone" maxlength="11" placeholder="Enter 11-digit phone number" type="text">
            <span v-if="errors.phone" class="error-text">{{ errors.phone }}</span>
          </label>
          <div class="dialog-actions">
            <button class="ghost-btn" type="button" @click="closeNewAddressDialog">Cancel</button>
            <button class="primary-btn" type="button" @click="addNewAddress">Save Address</button>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useTakeoutStore } from '@/apps/takeout/stores/takeout'

  const router = useRouter()
  const store = useTakeoutStore()

  const selectedMerchant = computed(() => store.selectedMerchant || store.featuredMerchant)

  onMounted(async () => {
    await store.startSession()
    store.markCheckoutViewed()
  })

  function goMerchant () {
    const merchantId = store.selectedMerchantId || store.cartMerchantId || store.featuredMerchant?.id
    if (!merchantId) {
      router.push('/apps/takeout')
      return
    }
    router.push(`/apps/takeout/merchant/${merchantId}`)
  }

  function goHome () {
    router.push('/apps/takeout')
    store.markHomeViewed()
  }

  function toggleCoupon (couponId) {
    store.selectCoupon(store.selectedCouponId === couponId ? '' : couponId)
  }

  function saveSnapshot () {
    store.saveCheckpoint('checkout', '/apps/takeout/checkout')
  }

  async function submitOrder () {
    const orderId = await store.submitOrder()
    if (!orderId) return
    router.push(`/apps/takeout/order/${orderId}`)
  }

  // New address dialog
  const showNewAddressDialog = ref(false)
  const newAddress = ref({ label: '', contact: '', detail: '', phone: '' })
  const errors = ref({ contact: '', phone: '' })

  function closeNewAddressDialog () {
    showNewAddressDialog.value = false
    newAddress.value = { label: '', contact: '', detail: '', phone: '' }
    errors.value = { contact: '', phone: '' }
  }

  function validateNewAddress () {
    let valid = true
    errors.value = { contact: '', phone: '' }

    if (!newAddress.value.contact || !newAddress.value.contact.trim()) {
      errors.value.contact = 'Enter contact name'
      valid = false
    }

    const phone = newAddress.value.phone || ''
    if (!phone) {
      errors.value.phone = 'Enter phone number'
      valid = false
    } else if (!/^\d{11}$/.test(phone)) {
      errors.value.phone = 'Must be 11 digits'
      valid = false
    }

    return valid
  }

  const paymentMethods = [
    { id: 'wechat', name: 'WeChat Pay', icon: '💳', desc: 'Recommended' },
    { id: 'alipay', name: 'Alipay', icon: '💰', desc: '' },
    { id: 'online', name: 'Online Pay', icon: '🏦', desc: 'Bank Card' },
  ]
  const selectedPayment = ref('wechat')

  function addNewAddress () {
    if (!validateNewAddress()) return
    if (!newAddress.value.label || !newAddress.value.detail) return
    const id = `addr_new_${Date.now()}`
    const addr = {
      id,
      label: newAddress.value.label,
      contact: `${newAddress.value.contact} ${newAddress.value.phone}`,
      detail: newAddress.value.detail,
      tag: 'New',
    }
    store.addresses.push(addr)
    store.selectAddress(id)
    closeNewAddressDialog()
  }
</script>

<style scoped>
.checkout-page {
  min-height: 100vh;
  padding: 24px 24px 46px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--takeout-surface) 70%, white) 0%, #fff 100%);
  color: #2d170f;
}

.checkout-shell {
  max-width: 1320px;
  margin: 0 auto;
}

.checkout-header,
.form-card,
.summary-card,
.empty-card {
  border-radius: 26px;
  border: 1px solid rgba(112, 61, 32, 0.12);
  background: rgba(255, 252, 248, 0.94);
  box-shadow: 0 20px 48px rgba(121, 62, 37, 0.08);
}

.checkout-header {
  display: flex;
  justify-content: space-between;
  gap: 18px;
  padding: 24px 28px;
}

.back-link {
  border: 0;
  background: transparent;
  color: var(--takeout-accent);
  padding: 0;
  cursor: pointer;
}

.eyebrow,
.section-kicker {
  margin: 0;
  font-size: 0.8rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: color-mix(in srgb, var(--takeout-accent) 78%, #5d3a29);
}

.checkout-header h1,
.section-head h2,
.section-head h3,
.select-card strong {
  font-family: 'Avenir Next', 'PingFang SC', sans-serif;
}

.header-actions,
.section-head,
.summary-footer,
.mode-row,
.line-item,
.price-box div {
  display: flex;
  justify-content: space-between;
  gap: 14px;
  align-items: center;
}

.checkout-grid {
  display: grid;
  grid-template-columns: 1.06fr 0.94fr;
  gap: 20px;
  margin-top: 20px;
}

.form-column,
.summary-column {
  display: grid;
  gap: 16px;
}

.form-card,
.summary-card {
  padding: 20px;
}

.card-grid {
  display: grid;
  gap: 12px;
  margin-top: 14px;
}

.select-card,
.mode-pill {
  width: 100%;
  border-radius: 20px;
  border: 1px solid rgba(112, 61, 32, 0.12);
  background: rgba(255, 255, 255, 0.94);
  padding: 14px 16px;
  text-align: left;
  cursor: pointer;
}

.select-card.active,
.mode-pill.active {
  background: color-mix(in srgb, var(--takeout-surface) 68%, white);
  border-color: color-mix(in srgb, var(--takeout-accent) 36%, rgba(112, 61, 32, 0.16));
}

.mode-row {
  flex-wrap: wrap;
  margin-top: 14px;
}

.mode-pill {
  width: auto;
}

.reserve-note,
.remark-box span,
.empty-card,
.select-card p,
.select-card small,
.line-item p {
  color: rgba(45, 23, 15, 0.7);
}

.remark-box {
  display: grid;
  gap: 8px;
  margin-top: 14px;
}

.remark-box textarea {
  width: 100%;
  min-height: 110px;
  resize: vertical;
  border-radius: 18px;
  border: 1px solid rgba(112, 61, 32, 0.12);
  padding: 14px;
  background: rgba(255, 255, 255, 0.96);
  font: inherit;
}

.line-items,
.price-box {
  display: grid;
  gap: 12px;
  margin-top: 14px;
}

.line-item {
  border-radius: 18px;
  padding: 12px 14px;
  background: rgba(255, 248, 242, 0.92);
  border: 1px solid rgba(112, 61, 32, 0.08);
}

.price-box {
  padding-top: 14px;
  border-top: 1px dashed rgba(112, 61, 32, 0.14);
}

.eta-chip {
  border-radius: 999px;
  padding: 8px 12px;
  background: color-mix(in srgb, var(--takeout-surface) 72%, white);
}

.primary-btn,
.ghost-btn {
  border-radius: 999px;
  border: 0;
  padding: 12px 18px;
  cursor: pointer;
  font: inherit;
}

.primary-btn {
  background: var(--takeout-accent);
  color: white;
}

.ghost-btn {
  background: rgba(255, 255, 255, 0.94);
  color: #4b2415;
  border: 1px solid rgba(112, 61, 32, 0.14);
}

.empty-card {
  padding: 24px;
  margin-top: 20px;
}

.empty-card.large {
  display: grid;
  gap: 14px;
}

.empty-actions {
  display: flex;
  gap: 12px;
}

@media (max-width: 1080px) {
  .checkout-grid,
  .checkout-header {
    grid-template-columns: 1fr;
    flex-direction: column;
  }
}

@media (max-width: 720px) {
  .checkout-page {
    padding: 18px 16px 34px;
  }

  .checkout-header,
  .form-card,
  .summary-card,
  .empty-card {
    border-radius: 22px;
  }
}

.add-card {
  border-radius: 18px;
  border: 1px dashed rgba(44, 23, 15, 0.24);
  background: rgba(255, 248, 242, 0.7);
  padding: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  font: inherit;
  color: rgba(44, 23, 15, 0.6);
}

.add-card span:first-child {
  font-size: 1.4rem;
  line-height: 1;
}

.add-card span:last-child {
  font-size: 0.88rem;
}

.payment-grid {
  display: grid;
  gap: 12px;
  margin-top: 14px;
}

.payment-grid .select-card {
  display: flex;
  align-items: center;
  gap: 14px;
}

.payment-icon {
  font-size: 1.6rem;
  width: 36px;
  text-align: center;
}

.check-mark {
  color: var(--takeout-accent);
  font-size: 1.2rem;
  font-weight: bold;
  margin-left: auto;
}

.dialog-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.48);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.dialog-card {
  background: white;
  border-radius: 24px;
  padding: 28px;
  width: 360px;
  max-width: 90vw;
  display: grid;
  gap: 16px;
}

.dialog-card h2 {
  margin: 0;
  font-size: 1.2rem;
}

.input-group {
  display: grid;
  gap: 6px;
}

.input-group span {
  font-size: 0.85rem;
  color: rgba(45, 23, 15, 0.72);
}

.input-group input {
  width: 100%;
  padding: 11px 14px;
  border-radius: 14px;
  border: 1px solid rgba(45, 23, 15, 0.14);
  font: inherit;
  box-sizing: border-box;
}

.error-text {
  color: #d32f2f;
  font-size: 0.78rem;
  margin-top: 2px;
}

.dialog-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 4px;
}
</style>
