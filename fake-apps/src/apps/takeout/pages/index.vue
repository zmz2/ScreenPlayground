<template>
  <div class="takeout-home" data-testid="takeout-home-root" :style="store.pageVars">
    <section class="home-bar">
      <div class="home-bar-left">
        <button class="city-picker" data-testid="takeout-city-picker" type="button" @click="openCityPicker">
          <span class="city-pin">📍</span>
          <span>Location</span>
          <span class="city-name">{{ store.sessionMeta.neighborhood || 'Select' }}</span>
          <span class="city-arrow">▼</span>
        </button>
        <h1>Nearby Restaurants</h1>
        <p class="muted">{{ hasActiveOrder ? `${activeOrders.length} order(s) still delivering. You can continue adding items.` : 'Pick a convenient store and place your order.' }}</p>
      </div>
      <div class="bar-actions">
        <button class="ghost-btn" data-testid="takeout-open-my" type="button" @click="openProfile">
          Profile
        </button>
        <template v-if="!isLoggedIn">
          <button class="ghost-btn" data-testid="takeout-login-btn" type="button" @click="showLoginDialog = true">
            Login
          </button>
          <button class="ghost-btn" data-testid="takeout-register-btn" type="button" @click="showRegisterDialog = true">
            Register
          </button>
        </template>
        <button class="ghost-btn" data-testid="takeout-open-history" type="button" @click="openHistory">
          Order History
        </button>
        <button
          class="ghost-btn"
          data-testid="takeout-open-active-order"
          :disabled="!hasActiveOrder"
          type="button"
          @click="openActiveOrder"
        >
          Track Delivery
        </button>
        <button
          class="primary-btn"
          data-testid="takeout-home-go-checkout"
          :disabled="!store.cartReady"
          type="button"
          @click="goCheckout"
        >
          Checkout
        </button>
      </div>
    </section>

    <section class="status-row">
      <article class="status-card">
        <span>Recommended Scene</span>
        <strong data-testid="takeout-session-tag">{{ store.sessionMeta.sessionTag || 'Loading' }}</strong>
      </article>
      <article class="status-card" data-testid="takeout-featured-merchant">
        <span>Featured Restaurant</span>
        <strong>{{ featuredMerchant?.name || 'Loading...' }}</strong>
        <button class="link-btn" data-testid="takeout-open-featured" type="button" @click="openFeatured">
          View Menu
        </button>
      </article>
      <article class="status-card">
        <span>Cart</span>
        <strong>{{ cartItemCount }} items</strong>
        <small>Total: ¥{{ cartTotal }}</small>
      </article>
      <article class="status-card" :class="{ 'status-card--active': activeOrders.length > 0 }">
        <span>In Progress</span>
        <strong>{{ activeOrders.length }} order(s)</strong>
        <small>{{ latestOrderLabel }}</small>
      </article>
    </section>

    <!-- Banner Carousel -->
    <section class="banner-section" data-testid="takeout-banner">
      <div class="banner-track">
        <article
          v-for="(banner, i) in banners"
          :key="banner.id"
          class="banner-card"
          :class="{ active: currentBanner === i }"
          data-testid="takeout-banner-item"
          @click="handleBannerClick(banner)"
        >
          <div class="banner-img" :style="{ background: banner.gradient }">
            <strong>{{ banner.title }}</strong>
            <p>{{ banner.subtitle }}</p>
          </div>
        </article>
      </div>
      <div class="banner-dots">
        <span
          v-for="(banner, i) in banners"
          :key="banner.id"
          class="dot"
          :class="{ active: currentBanner === i }"
          @click="currentBanner = i"
        />
      </div>
    </section>

    <!-- Category Navigation -->
    <section class="category-section">
      <div class="category-grid">
        <button
          v-for="cat in categories"
          :key="cat.id"
          class="category-icon-btn"
          data-testid="takeout-category-btn"
          type="button"
          @click="handleCategoryClick(cat)"
        >
          <span class="cat-emoji">{{ cat.emoji }}</span>
          <span>{{ cat.name }}</span>
        </button>
      </div>
    </section>

    <section v-if="homeActiveOrders.length > 0 || homeNotices.length > 0" class="live-strip">
      <div v-if="homeActiveOrders.length > 0" class="live-column">
        <article
          v-for="order in homeActiveOrders"
          :key="order.orderId"
          class="order-card"
          data-testid="takeout-home-active-order"
          @click="openOrder(order.orderId)"
        >
          <div class="live-card-head">
            <div>
              <span>Order in Delivery</span>
              <strong>{{ order.merchantName }}</strong>
            </div>
            <button class="ghost-btn small" type="button" @click.stop="openOrder(order.orderId)">
              Track
            </button>
          </div>
          <div class="order-card-meta">
            <span>{{ order.statusLabel }}</span>
            <span>{{ order.etaText }}</span>
            <span>{{ order.riderLine }}</span>
          </div>
          <p class="order-card-address">{{ order.addressLabel }}</p>
        </article>
      </div>

      <div v-if="homeNotices.length > 0" class="live-column">
        <article v-for="notice in homeNotices" :key="notice.id" class="notice-card" :class="notice.tone">
          <div class="live-card-head">
            <div>
              <span>Latest Updates</span>
              <strong>{{ notice.title }}</strong>
            </div>
            <button
              v-if="notice.orderId"
              class="ghost-btn small"
              type="button"
              @click.stop="openOrder(notice.orderId)"
            >
              View
            </button>
          </div>
          <p>{{ notice.detail }}</p>
          <small>{{ notice.createdAt }}</small>
        </article>
      </div>
    </section>

    <section class="merchant-panel">
      <div class="panel-head">
        <h2>Restaurant List</h2>
        <span class="muted">{{ store.filteredMerchants.length }} restaurants</span>
      </div>

      <div class="filter-row">
        <label class="filter-box wide">
          <span>Search</span>
          <input
            v-model="keyword"
            placeholder="Restaurant, cuisine, signature dish"
            type="text"
            @input="applyFilters"
          >
        </label>
        <label class="filter-box">
          <span>Sort</span>
          <select v-model="sort" @change="applySort">
            <option value="smart">Smart Sort</option>
            <option value="eta">Fastest Delivery</option>
            <option value="fee">Lowest Fee</option>
            <option value="rating">Highest Rated</option>
          </select>
        </label>
        <label class="filter-toggle">
          <input v-model="onlyOpen" type="checkbox" @change="applyOpenToggle">
          <span>Open Only</span>
        </label>
      </div>

      <div v-if="store.loading" class="inline-alert">Refreshing restaurant data…</div>
      <div v-else-if="store.error" class="inline-alert error">{{ store.error }}</div>
      <div v-else-if="store.filteredMerchants.length === 0" class="empty-card">
        No matching restaurants. Adjust your filters and try again.
      </div>

      <div v-else class="merchant-grid">
        <article
          v-for="merchant in store.filteredMerchants"
          :key="merchant.id"
          class="merchant-card"
          :data-testid="`takeout-merchant-card-${merchant.id}`"
          @click="openMerchant(merchant.id)"
        >
          <div class="merchant-card-top">
            <div>
              <h3>{{ merchant.name }}</h3>
              <p class="merchant-subtitle">{{ merchant.subtitle }}</p>
            </div>
            <span class="status-pill" :class="merchant.open ? 'open' : 'closed'">
              {{ merchant.open ? 'Open' : 'Closed' }}
            </span>
          </div>
          <div class="merchant-meta">
            <span>{{ merchant.rating }} rating</span>
            <span>{{ merchant.delivery?.eta }} min</span>
            <span>{{ merchant.delivery?.fee }} delivery fee</span>
            <span>¥{{ merchant.price?.minOrder }} min order</span>
          </div>
          <button class="ghost-btn small" type="button" @click.stop="openMerchant(merchant.id)">
            View Menu
          </button>
        </article>
      </div>
    </section>

    <!-- Login Dialog -->
    <div v-if="showLoginDialog" class="dialog-overlay" @click.self="showLoginDialog = false">
      <div class="login-dialog">
        <h2>Login with Phone</h2>
        <label class="input-group">
          <span>Phone</span>
          <input v-model="loginPhone" maxlength="11" placeholder="Enter phone number" type="tel">
        </label>
        <label class="input-group">
          <span>Password</span>
          <input v-model="loginPassword" placeholder="Enter password" type="password">
        </label>
        <div class="dialog-actions">
          <button class="ghost-btn" type="button" @click="showLoginDialog = false">Cancel</button>
          <button class="primary-btn" data-testid="takeout-login-submit" type="button" @click="doLogin">Login</button>
        </div>
        <p class="register-hint">
          No account? <button type="button" @click="showRegisterDialog = true; showLoginDialog = false">Register</button>
        </p>
      </div>
    </div>

    <!-- Register Dialog -->
    <div v-if="showRegisterDialog" class="dialog-overlay" @click.self="showRegisterDialog = false">
      <div class="login-dialog">
        <h2>New User Registration</h2>
        <label class="input-group">
          <span>Phone</span>
          <input v-model="regPhone" maxlength="11" placeholder="Enter phone number" type="tel">
        </label>
        <label class="input-group">
          <span>Verification Code</span>
          <div class="code-row">
            <input v-model="regCode" maxlength="6" placeholder="Enter code" type="text">
            <button class="code-btn" :disabled="codeCooldown > 0" type="button" @click="sendCode">
              {{ codeCooldown > 0 ? `${codeCooldown}s` : 'Get Code' }}
            </button>
          </div>
        </label>
        <div class="dialog-actions">
          <button class="ghost-btn" type="button" @click="showRegisterDialog = false">Cancel</button>
          <button class="primary-btn" type="button" @click="doRegister">Complete Registration</button>
        </div>
        <p class="register-hint">
          Have an account? <button type="button" @click="showLoginDialog = true; showRegisterDialog = false">Login</button>
        </p>
      </div>
    </div>

    <!-- City Picker Dialog -->
    <div v-if="showCityDialog" class="dialog-overlay" @click.self="showCityDialog = false">
      <div class="login-dialog">
        <h2>Select City</h2>
        <div class="city-list">
          <button
            v-for="city in cities"
            :key="city"
            class="city-item"
            :class="{ active: selectedCity === city }"
            type="button"
            @click="selectedCity = city"
          >
            {{ city }}
          </button>
        </div>
        <div class="dialog-actions">
          <button class="ghost-btn" type="button" @click="showCityDialog = false">Cancel</button>
          <button class="primary-btn" type="button" @click="confirmCity">Confirm</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useTakeoutStore } from '@/apps/takeout/stores/takeout'

  const router = useRouter()
  const store = useTakeoutStore()

  const isLoggedIn = computed(() => store.lastActionText?.includes('Logged in') || store.lastActionText?.includes('Registration successful'))

  const featuredMerchant = computed(() => store.featuredMerchant)
  const activeOrders = computed(() => store.activeOrders)
  const hasActiveOrder = computed(() => activeOrders.value.length > 0 || store.orders.length > 0)
  const latestOrderLabel = computed(() => activeOrders.value[0]?.merchantName || 'No orders')
  const homeActiveOrders = computed(() => activeOrders.value.slice(0, 2))
  const homeNotices = computed(() => store.notifications.slice(0, 2))
  const cartItemCount = computed(() => store.cartItemCount)
  const cartTotal = computed(() => store.cartSummary.total.toFixed(2))
  const keyword = computed({
    get: () => store.keyword,
    set: value => store.setKeyword(value),
  })
  const sort = computed({
    get: () => store.sort,
    set: value => store.setSort(value),
  })
  const onlyOpen = computed({
    get: () => store.onlyOpen,
    set: value => store.setOnlyOpen(value),
  })

  onMounted(async () => {
    await store.startSession()
    store.markHomeViewed()
  })

  function applyFilters () {
    store.setKeyword(keyword.value)
  }

  function applySort () {
    store.setSort(sort.value)
  }

  function applyOpenToggle () {
    store.setOnlyOpen(onlyOpen.value)
  }

  function openFeatured () {
    const merchantId = featuredMerchant.value?.id || store.filteredMerchants[0]?.id || ''
    if (!merchantId) return
    openMerchant(merchantId)
  }

  function openMerchant (merchantId) {
    if (!store.selectMerchant(merchantId)) return
    router.push(`/apps/takeout/merchant/${merchantId}`)
  }

  function openOrder (orderId) {
    if (!store.openOrder(orderId)) return
    router.push(`/apps/takeout/order/${orderId}`)
  }

  function openActiveOrder () {
    const target = store.activeOrders[0]?.orderId || store.orders[0]?.orderId || ''
    if (!target) return
    openOrder(target)
  }

  function openHistory () {
    router.push('/apps/takeout/history')
  }

  function goCheckout () {
    if (!store.cartReady) {
      openFeatured()
      return
    }
    router.push('/apps/takeout/checkout')
  }

  function openProfile () {
    router.push('/apps/takeout/profile')
  }

  // Login / Register dialog state
  const showLoginDialog = ref(false)
  const showRegisterDialog = ref(false)
  const loginPhone = ref('')
  const loginPassword = ref('')
  const regPhone = ref('')
  const regCode = ref('')
  const codeCooldown = ref(0)

  function doLogin () {
    if (!loginPhone.value || !loginPassword.value) return
    showLoginDialog.value = false
    store.lastActionText = `Logged in as ${loginPhone.value.slice(0, 3)}****${loginPhone.value.slice(-4)}`
  }

  function doRegister () {
    if (!regPhone.value || !regCode.value) return
    showRegisterDialog.value = false
    store.lastActionText = `Registration successful, auto logged in as ${regPhone.value.slice(0, 3)}****${regPhone.value.slice(-4)}`
  }

  function sendCode () {
    if (codeCooldown.value > 0 || !regPhone.value) return
    codeCooldown.value = 60
    const timer = setInterval(() => {
      codeCooldown.value--
      if (codeCooldown.value <= 0) clearInterval(timer)
    }, 1000)
  }

  const cities = ['All', 'Pudong', 'Xuhui', 'Jing\'an', 'Haidian', 'Chaoyang', 'Tianhe', 'Xihu']
  const showCityDialog = ref(false)
  const selectedCity = ref('')

  function openCityPicker () {
    selectedCity.value = store.sessionMeta.neighborhood || cities[0]
    showCityDialog.value = true
  }

  function confirmCity () {
    store.sessionMeta.neighborhood = selectedCity.value
    showCityDialog.value = false
  }

  const banners = [
    {
      id: 'bn_1',
      title: 'New User: ¥10 Off',
      subtitle: 'First order: ¥20 min, ¥10 off',
      gradient: 'linear-gradient(135deg, #ff6b35 0%, #f7c59f 100%)',
      route: '/apps/takeout?promo=newuser',
    },
    {
      id: 'bn_2',
      title: 'On-Time Guarantee',
      subtitle: 'Coupon back if delivery is 10 min late',
      gradient: 'linear-gradient(135deg, #2ec4b6 0%, #a8e6cf 100%)',
      route: '/apps/takeout?promo=guarantee',
    },
    {
      id: 'bn_3',
      title: 'Late Night: 20% Off',
      subtitle: 'After 22:00, limited offers at select restaurants',
      gradient: 'linear-gradient(135deg, #7b2ff7 0%, #c77dff 100%)',
      route: '/apps/takeout?promo=night',
    },
  ]
  const currentBanner = ref(0)

  const categories = [
    { id: 'cat_food', name: 'Food', emoji: '🍜' },
    { id: 'cat_fast', name: 'Fast Food', emoji: '🍔' },
    { id: 'cat_soup', name: 'Soup', emoji: '🍲' },
    { id: 'cat_dessert', name: 'Dessert', emoji: '🍰' },
    { id: 'cat_drink', name: 'Drinks', emoji: '🥤' },
    { id: 'cat_fruit', name: 'Fruit', emoji: '🍉' },
  ]

  function handleBannerClick (banner) {
    if (banner.route) {
      router.push(banner.route)
    } else {
      store.setKeyword('')
      store.setSort('rating')
    }
  }

  function handleCategoryClick (cat) {
    store.setKeyword(cat.name)
  }
</script>

<style scoped>
.takeout-home {
  min-height: 100vh;
  background: linear-gradient(180deg, color-mix(in srgb, var(--takeout-surface) 78%, #fff) 0%, #fff 100%);
  padding: 24px;
  color: #2c170f;
}

.home-bar,
.merchant-panel,
.status-card {
  border: 1px solid rgba(44, 23, 15, 0.12);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.94);
}

.home-bar {
  padding: 16px;
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.home-bar h1 {
  margin: 0;
  font-size: 1.6rem;
}

.bar-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.status-row {
  margin-top: 14px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.live-strip {
  margin-top: 14px;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.live-column {
  display: grid;
  gap: 10px;
}

.status-card {
  padding: 12px;
  display: grid;
  gap: 4px;
}

.order-card,
.notice-card {
  border: 1px solid rgba(44, 23, 15, 0.12);
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.96);
  padding: 14px;
  display: grid;
  gap: 8px;
}

.order-card {
  cursor: pointer;
}

.live-card-head {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.live-card-head span {
  display: block;
  font-size: 12px;
  color: rgba(44, 23, 15, 0.58);
}

.live-card-head strong {
  font-size: 1rem;
}

.order-card-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  color: rgba(44, 23, 15, 0.72);
  font-size: 0.88rem;
}

.order-card-address,
.notice-card p {
  margin: 0;
  color: rgba(44, 23, 15, 0.72);
  line-height: 1.5;
}

.notice-card small {
  color: rgba(44, 23, 15, 0.48);
}

.notice-card.info {
  background: linear-gradient(180deg, rgba(229, 239, 255, 0.8) 0%, rgba(255, 255, 255, 0.96) 100%);
}

.notice-card.warn {
  background: linear-gradient(180deg, rgba(255, 241, 228, 0.88) 0%, rgba(255, 255, 255, 0.96) 100%);
}

.notice-card.success {
  background: linear-gradient(180deg, rgba(232, 247, 234, 0.9) 0%, rgba(255, 255, 255, 0.96) 100%);
}

.status-card span {
  font-size: 12px;
  color: rgba(44, 23, 15, 0.58);
}

.status-card strong {
  font-size: 1rem;
}

.status-card--active {
  border-color: var(--takeout-accent);
  background: linear-gradient(180deg, rgba(255, 107, 53, 0.08) 0%, rgba(255, 255, 255, 0.96) 100%);
  box-shadow: 0 0 0 1px var(--takeout-accent);
}

.status-card--active strong {
  color: var(--takeout-accent);
}

.status-card small {
  color: rgba(44, 23, 15, 0.62);
}

.merchant-panel {
  margin-top: 16px;
  padding: 16px;
  display: grid;
  gap: 12px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.filter-row {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.filter-box,
.filter-toggle {
  padding: 8px 12px;
  border-radius: 12px;
  border: 1px solid rgba(44, 23, 15, 0.12);
  display: grid;
  gap: 6px;
}

.filter-box.wide {
  flex: 1;
}

.merchant-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 10px;
}

.merchant-card {
  border: 1px solid rgba(44, 23, 15, 0.12);
  border-radius: 14px;
  padding: 12px;
  display: grid;
  gap: 10px;
  cursor: pointer;
}

.merchant-card-top {
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

.merchant-card h3 {
  margin: 0;
  font-size: 1rem;
}

.merchant-subtitle {
  margin: 4px 0 0;
  color: rgba(44, 23, 15, 0.66);
}

.merchant-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  color: rgba(44, 23, 15, 0.72);
  font-size: 0.88rem;
}

.status-pill {
  padding: 6px 10px;
  border-radius: 999px;
  font-size: 0.78rem;
}

.status-pill.open {
  background: rgba(102, 186, 122, 0.2);
  color: #1b6d1b;
}

.status-pill.closed {
  background: rgba(213, 111, 111, 0.2);
  color: #832727;
}

.inline-alert {
  border-radius: 12px;
  border: 1px solid rgba(44, 23, 15, 0.1);
  padding: 10px 12px;
}

.inline-alert.error {
  border-color: rgba(220, 69, 69, 0.4);
  background: rgba(255, 230, 230, 0.9);
}

.empty-card {
  border: 1px dashed rgba(44, 23, 15, 0.28);
  border-radius: 12px;
  padding: 16px;
  text-align: center;
  color: rgba(44, 23, 15, 0.7);
}

.primary-btn,
.ghost-btn,
.link-btn {
  border-radius: 999px;
  border: 0;
  padding: 10px 16px;
  cursor: pointer;
  font: inherit;
}

.primary-btn {
  background: var(--takeout-accent);
  color: white;
}

.ghost-btn {
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(44, 23, 15, 0.12);
  color: #2c170f;
}

.small {
  width: fit-content;
  padding: 8px 12px;
  font-size: 0.85rem;
}

.link-btn {
  padding: 0;
  border-radius: 0;
  background: transparent;
  color: var(--takeout-accent);
  width: fit-content;
}

.muted {
  color: rgba(44, 23, 15, 0.6);
}

@media (max-width: 960px) {
  .home-bar {
    flex-direction: column;
  }

  .status-row {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .live-strip {
    grid-template-columns: 1fr;
  }
}

.home-bar-left {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.city-picker {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  background: transparent;
  cursor: pointer;
  font: inherit;
  color: var(--takeout-accent);
  padding: 4px 0;
  font-size: 0.95rem;
  font-weight: 600;
}

.city-pin {
  font-size: 0.9rem;
}

.city-arrow {
  font-size: 0.7rem;
  opacity: 0.7;
}

.banner-section {
  margin-top: 14px;
  position: relative;
}

.banner-track {
  display: flex;
  gap: 10px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  scrollbar-width: none;
}

.banner-track::-webkit-scrollbar {
  display: none;
}

.banner-card {
  flex: 0 0 85%;
  scroll-snap-align: start;
  border-radius: 18px;
  overflow: hidden;
  cursor: pointer;
  border: 1px solid rgba(44, 23, 15, 0.1);
}

.banner-img {
  padding: 20px 22px;
  min-height: 110px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 6px;
}

.banner-img strong {
  font-size: 1.15rem;
  color: white;
}

.banner-img p {
  margin: 0;
  font-size: 0.88rem;
  color: rgba(255, 255, 255, 0.88);
}

.banner-dots {
  display: flex;
  justify-content: center;
  gap: 6px;
  margin-top: 10px;
}

.dot {
  width: 6px;
  height: 6px;
  border-radius: 999px;
  background: rgba(44, 23, 15, 0.2);
  cursor: pointer;
  transition: all 0.2s;
}

.dot.active {
  width: 18px;
  background: var(--takeout-accent);
}

.category-section {
  margin-top: 14px;
}

.category-grid {
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 4px;
  scrollbar-width: none;
}

.category-grid::-webkit-scrollbar {
  display: none;
}

.category-icon-btn {
  flex: 0 0 auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 6px;
  padding: 14px 16px;
  border-radius: 16px;
  border: 1px solid rgba(44, 23, 15, 0.1);
  background: rgba(255, 255, 255, 0.92);
  cursor: pointer;
  min-width: 72px;
  font: inherit;
  color: #2c170f;
}

.cat-emoji {
  font-size: 1.6rem;
}

.category-icon-btn span:last-child {
  font-size: 0.78rem;
  white-space: nowrap;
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

.login-dialog {
  background: white;
  border-radius: 24px;
  padding: 28px;
  width: 340px;
  max-width: 90vw;
  display: grid;
  gap: 16px;
}

.login-dialog h2 {
  margin: 0;
  text-align: center;
  font-size: 1.2rem;
}

.input-group {
  display: grid;
  gap: 6px;
}

.input-group span {
  font-size: 0.85rem;
  color: rgba(44, 23, 15, 0.72);
}

.input-group input {
  width: 100%;
  padding: 11px 14px;
  border-radius: 14px;
  border: 1px solid rgba(44, 23, 15, 0.14);
  font: inherit;
  box-sizing: border-box;
}

.code-row {
  display: flex;
  gap: 10px;
}

.code-row input {
  flex: 1;
}

.code-btn {
  padding: 10px 12px;
  border-radius: 14px;
  border: 1px solid rgba(44, 23, 15, 0.14);
  background: color-mix(in srgb, var(--takeout-surface) 60%, white);
  cursor: pointer;
  white-space: nowrap;
  font: inherit;
  color: var(--takeout-accent);
}

.code-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.dialog-actions {
  display: flex;
  gap: 10px;
  justify-content: flex-end;
  margin-top: 4px;
}

.register-hint {
  text-align: center;
  font-size: 0.88rem;
  color: rgba(44, 23, 15, 0.66);
  margin: 0;
}

.register-hint button {
  background: none;
  border: none;
  color: var(--takeout-accent);
  cursor: pointer;
  font: inherit;
}

.city-list {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 8px;
  margin-top: 8px;
}

.city-item {
  padding: 10px 14px;
  border-radius: 12px;
  border: 1px solid rgba(44, 23, 15, 0.14);
  background: rgba(255, 255, 255, 0.96);
  cursor: pointer;
  font: inherit;
  color: #2c170f;
  text-align: center;
  transition: all 0.2s;
}

.city-item.active {
  background: color-mix(in srgb, var(--takeout-surface) 72%, white);
  border-color: var(--takeout-accent);
  color: var(--takeout-accent);
}
</style>
