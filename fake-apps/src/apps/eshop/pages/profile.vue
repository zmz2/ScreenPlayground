<template>
  <div class="profile-page">
    <div v-if="store.toastText" class="toast"><span>{{ store.toastText }}</span></div>

    <div v-if="store.isLoggedIn" class="profile-header">
      <div class="avatar-circle">{{ avatarLetter }}</div>
      <div class="user-info">
        <h3>{{ store.user.nickname }}</h3>
        <span class="member-badge" :style="{ background: store.memberLevel.color }">{{ store.memberLevel.name }}</span>
      </div>
      <button class="edit-btn" @click="router.push('/apps/eshop/profile-edit')">Edit</button>
    </div>

    <div v-else class="profile-header" @click="router.push('/apps/eshop/login')">
      <div class="avatar-circle">?</div>
      <div class="user-info">
        <h3>Tap to Login</h3>
        <p>Login to enjoy more benefits</p>
      </div>
    </div>

    <!-- Order quick links -->
    <div class="order-section">
      <div class="order-header">
        <h4>My Orders</h4>
        <span class="order-more" @click="goAllOrders">View All ›</span>
      </div>
      <div class="order-grid">
        <div class="order-quick" @click="goOrders('pending')">
          <span>💰</span>
          <span>Pending</span>
          <span v-if="store.orderStats.pending" class="oq-badge">{{ store.orderStats.pending }}</span>
        </div>
        <div class="order-quick" @click="goOrders('shipping')">
          <span>📦</span>
          <span>Shipping</span>
        </div>
        <div class="order-quick" @click="goOrders('completed')">
          <span>✅</span>
          <span>Completed</span>
        </div>
        <div class="order-quick" @click="goOrders('cancelled')">
          <span>❌</span>
          <span>Cancelled</span>
        </div>
      </div>
    </div>

    <!-- Menu -->
    <div class="menu-section">
      <div class="menu-item" @click="router.push('/apps/eshop/favorites')">
        <span class="menu-icon">❤️</span>
        <span class="menu-text">My Favorites</span>
        <span class="menu-arrow">›</span>
      </div>
      <div class="menu-item" @click="router.push('/apps/eshop/coupons')">
        <span class="menu-icon">🎫</span>
        <span class="menu-text">Coupons</span>
        <span class="menu-arrow">›</span>
      </div>
      <div class="menu-item" @click="router.push('/apps/eshop/addresses')">
        <span class="menu-icon">📍</span>
        <span class="menu-text">Address Management</span>
        <span class="menu-arrow">›</span>
      </div>
      <div class="menu-item" @click="router.push('/apps/eshop/profile-edit')">
        <span class="menu-icon">👤</span>
        <span class="menu-text">Profile</span>
        <span class="menu-arrow">›</span>
      </div>
      <div v-if="store.isLoggedIn" class="menu-item logout" @click="store.logout(); router.push('/apps/eshop')">
        <span class="menu-icon">🚪</span>
        <span class="menu-text">Logout</span>
        <span class="menu-arrow">›</span>
      </div>
    </div>

    <!-- Bottom nav -->
    <nav class="bottom-nav">
      <div class="nav-item" @click="router.push('/apps/eshop')"><span>🏠</span><span>Home</span></div>
      <div class="nav-item" @click="router.push('/apps/eshop/search')"><span>🔍</span><span>Categories</span></div>
      <div class="nav-item" @click="router.push('/apps/eshop/cart')"><span>🛒</span><span>Cart</span></div>
      <div class="nav-item active"><span>👤</span><span>Profile</span></div>
    </nav>
  </div>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import { useEshopStore } from '@/apps/eshop/stores/eshop'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const store = useEshopStore()

  const avatarLetter = computed(() => store.user?.nickname?.charAt(0)?.toUpperCase() || '?')

  function goOrders (tab) {
    router.push({ path: '/apps/eshop/orders', query: { tab } })
  }
  function goAllOrders () {
    eventBus.emit('apps:eshop:navigate_to_orders', { action: 'navigate_to_orders' })
    router.push('/apps/eshop/orders')
  }

  onMounted(() => {
    store.initApp()
  })
</script>

<style scoped>
.profile-page { min-height: 100vh; background: #f5f5f5; padding-bottom: 60px; }
.toast { position: fixed; top: 20px; left: 50%; transform: translateX(-50%); z-index: 9999; padding: 10px 24px; border-radius: 999px; font-size: 14px; font-weight: 600; background: rgba(0,0,0,0.75); color: #fff; }

.profile-header { background: linear-gradient(135deg, #ff6b6b, #ee5a24); padding: 30px 20px; display: flex; align-items: center; gap: 14px; color: #fff; cursor: pointer; }
.avatar-circle { width: 60px; height: 60px; border-radius: 50%; background: rgba(255,255,255,0.2); display: flex; align-items: center; justify-content: center; font-size: 28px; font-weight: 700; flex-shrink: 0; }
.user-info { flex: 1; }
.user-info h3 { margin: 0 0 4px; font-size: 1.1rem; }
.user-info p { margin: 0; font-size: 0.8rem; opacity: 0.8; }
.member-badge { padding: 2px 10px; border-radius: 999px; font-size: 0.75rem; color: #fff; display: inline-block; margin-top: 4px; }
.edit-btn { background: rgba(255,255,255,0.2); border: none; color: #fff; padding: 8px 14px; border-radius: 999px; cursor: pointer; font-size: 0.85rem; }

.order-section { background: #fff; margin-top: 8px; padding: 16px; }
.order-header { display: flex; justify-content: space-between; margin-bottom: 14px; }
.order-header h4 { margin: 0; font-size: 0.95rem; }
.order-more { color: #999; font-size: 0.85rem; cursor: pointer; }
.order-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
.order-quick { display: flex; flex-direction: column; align-items: center; gap: 6px; cursor: pointer; position: relative; }
.order-quick span:first-child { font-size: 24px; }
.order-quick span:last-child { font-size: 0.8rem; color: #666; }
.oq-badge { position: absolute; top: -4px; right: -4px; background: #ee5a24; color: #fff; font-size: 10px; padding: 1px 5px; border-radius: 999px; }

.menu-section { background: #fff; margin-top: 8px; }
.menu-item { display: flex; align-items: center; gap: 14px; padding: 16px; border-bottom: 1px solid #f5f5f5; cursor: pointer; }
.menu-item:last-child { border-bottom: none; }
.menu-icon { font-size: 20px; }
.menu-text { flex: 1; font-size: 0.92rem; }
.menu-arrow { color: #ccc; font-size: 1.2rem; }
.logout .menu-text { color: #e74c3c; }

.bottom-nav { position: fixed; bottom: 0; left: 0; right: 0; display: flex; background: #fff; box-shadow: 0 -2px 10px rgba(0,0,0,0.06); z-index: 100; }
.nav-item { flex: 1; display: flex; flex-direction: column; align-items: center; padding: 6px 0; font-size: 10px; color: #999; cursor: pointer; gap: 2px; }
.nav-item span:first-child { font-size: 20px; }
.nav-item.active { color: #ee5a24; }
</style>
