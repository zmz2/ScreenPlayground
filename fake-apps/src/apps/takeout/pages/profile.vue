<template>
  <div class="profile-page" data-testid="takeout-profile-root" :style="store.pageVars">
    <section class="profile-shell">
      <header class="profile-header">
        <button class="back-link" type="button" @click="goBack">← Back</button>
        <div class="profile-avatar">
          <div class="avatar-circle">{{ userInitial }}</div>
        </div>
        <h1>{{ isLoggedIn ? 'Logged In' : 'Not Logged In' }}</h1>
        <p class="muted">{{ isLoggedIn ? '138****1234' : 'Log in to manage your personal information' }}</p>
      </header>

      <section class="profile-stats">
        <article class="stat-card">
          <strong>{{ store.orders.length }}</strong>
          <span>Order History</span>
        </article>
        <article class="stat-card">
          <strong>{{ store.favorites.length }}</strong>
          <span>Favorites</span>
        </article>
        <article class="stat-card">
          <strong>{{ store.coupons.length }}</strong>
          <span>Coupons</span>
        </article>
      </section>

      <section class="profile-menu">
        <button class="menu-item" data-testid="takeout-profile-login-btn" type="button" @click="handleLogin">
          <span class="menu-icon">👤</span>
          <span>{{ isLoggedIn ? 'User Info' : 'Phone Login' }}</span>
          <span class="arrow">›</span>
        </button>
        <button class="menu-item" type="button" @click="openHistory">
          <span class="menu-icon">📋</span>
          <span>My Orders</span>
          <span class="arrow">›</span>
        </button>
        <button class="menu-item" type="button" @click="openFavorites">
          <span class="menu-icon">⭐</span>
          <span>My Favorites</span>
          <span class="arrow">›</span>
        </button>
        <button class="menu-item" type="button" @click="openAddresses">
          <span class="menu-icon">📍</span>
          <span>Delivery Address</span>
          <span class="arrow">›</span>
        </button>
        <button class="menu-item" type="button" @click="openCoupons">
          <span class="menu-icon">🎫</span>
          <span>Coupons</span>
          <span class="arrow">›</span>
        </button>
      </section>

      <section v-if="isLoggedIn" class="logout-section">
        <button class="logout-btn" data-testid="takeout-logout-btn" type="button" @click="handleLogout">
          Log Out
        </button>
      </section>

      <!-- Login Dialog -->
      <div v-if="showLoginDialog" class="dialog-overlay" @click.self="showLoginDialog = false">
        <div class="login-dialog">
          <h2>Phone Login</h2>
          <label class="input-group">
            <span>Phone Number</span>
            <input v-model="loginPhone" maxlength="11" placeholder="Enter phone number" type="tel">
          </label>
          <label class="input-group">
            <span>Password</span>
            <input v-model="loginPassword" placeholder="Enter password" type="password">
          </label>
          <div class="dialog-actions">
            <button class="ghost-btn" type="button" @click="showLoginDialog = false">Cancel</button>
            <button class="primary-btn" type="button" @click="doLogin">Log In</button>
          </div>
          <p class="register-hint">
            No account yet?<button type="button" @click="showRegisterDialog = true; showLoginDialog = false">Register Now</button>
          </p>
        </div>
      </div>

      <!-- Register Dialog -->
      <div v-if="showRegisterDialog" class="dialog-overlay" @click.self="showRegisterDialog = false">
        <div class="login-dialog">
          <h2>New User Registration</h2>
          <label class="input-group">
            <span>Phone Number</span>
            <input v-model="regPhone" maxlength="11" placeholder="Enter phone number" type="tel">
          </label>
          <label class="input-group">
            <span>Verification Code</span>
            <div class="code-row">
              <input v-model="regCode" maxlength="6" placeholder="Enter verification code" type="text">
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
            Already have an account?<button type="button" @click="showLoginDialog = true; showRegisterDialog = false">Go to Login</button>
          </p>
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

  const isLoggedIn = ref(true)
  const showLoginDialog = ref(false)
  const showRegisterDialog = ref(false)
  const loginPhone = ref('')
  const loginPassword = ref('')
  const regPhone = ref('')
  const regCode = ref('')
  const codeCooldown = ref(0)

  const userInitial = computed(() => isLoggedIn.value ? 'U' : '?')

  onMounted(async () => {
    await store.startSession()
  })

  function goBack () {
    router.back()
  }

  function handleLogin () {
    if (isLoggedIn.value) return
    showLoginDialog.value = true
  }

  function doLogin () {
    if (!loginPhone.value || !loginPassword.value) return
    isLoggedIn.value = true
    showLoginDialog.value = false
    store.lastActionText = `Logged in as ${loginPhone.value.slice(0, 3)}****${loginPhone.value.slice(-4)}`
  }

  function handleLogout () {
    isLoggedIn.value = false
    showLoginDialog.value = false
    store.lastActionText = 'Logged out'
    router.push('/apps/takeout')
  }

  function sendCode () {
    if (codeCooldown.value > 0 || !regPhone.value) return
    codeCooldown.value = 60
    const timer = setInterval(() => {
      codeCooldown.value--
      if (codeCooldown.value <= 0) clearInterval(timer)
    }, 1000)
  }

  function doRegister () {
    if (!regPhone.value || !regCode.value) return
    isLoggedIn.value = true
    showRegisterDialog.value = false
    store.lastActionText = `Registration successful, logged in as ${regPhone.value.slice(0, 3)}****${regPhone.value.slice(-4)}`
  }

  function openHistory () {
    router.push('/apps/takeout/history')
  }

  function openFavorites () {
    router.push('/apps/takeout')
  }

  function openAddresses () {
    router.push('/apps/takeout/checkout')
  }

  function openCoupons () {
    router.push('/apps/takeout/checkout')
  }
</script>

<style scoped>
.profile-page {
  min-height: 100vh;
  padding: 24px;
  background: linear-gradient(180deg, color-mix(in srgb, var(--takeout-surface) 78%, #fff) 0%, #fff 100%);
  color: #2c170f;
}

.profile-shell {
  max-width: 600px;
  margin: 0 auto;
  display: grid;
  gap: 16px;
}

.profile-header,
.profile-stats,
.profile-menu,
.logout-section {
  border-radius: 22px;
  border: 1px solid rgba(44, 23, 15, 0.12);
  background: rgba(255, 255, 255, 0.94);
}

.profile-header {
  padding: 28px 24px;
  text-align: center;
  display: grid;
  gap: 10px;
}

.back-link {
  border: 0;
  background: transparent;
  color: var(--takeout-accent);
  padding: 0;
  cursor: pointer;
  text-align: left;
}

.profile-avatar {
  margin: 8px auto;
}

.avatar-circle {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--takeout-accent) 20%, var(--takeout-surface));
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 1.8rem;
  color: var(--takeout-accent);
  margin: 0 auto;
}

.profile-header h1 {
  margin: 0;
  font-size: 1.3rem;
}

.profile-stats {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1px;
  overflow: hidden;
}

.stat-card {
  padding: 18px 12px;
  text-align: center;
  display: grid;
  gap: 6px;
}

.stat-card strong {
  font-size: 1.5rem;
  color: var(--takeout-accent);
}

.stat-card span {
  font-size: 0.82rem;
  color: rgba(44, 23, 15, 0.66);
}

.profile-menu {
  padding: 8px 0;
  overflow: hidden;
}

.menu-item {
  width: 100%;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px 20px;
  border: 0;
  background: transparent;
  cursor: pointer;
  text-align: left;
  border-bottom: 1px solid rgba(44, 23, 15, 0.06);
  font: inherit;
  color: #2c170f;
}

.menu-item:last-child {
  border-bottom: none;
}

.menu-icon {
  font-size: 1.2rem;
  width: 28px;
  text-align: center;
}

.menu-item span:nth-child(2) {
  flex: 1;
}

.arrow {
  font-size: 1.4rem;
  color: rgba(44, 23, 15, 0.36);
}

.logout-section {
  padding: 20px;
}

.logout-btn {
  width: 100%;
  padding: 14px;
  border-radius: 999px;
  border: 1px solid rgba(213, 111, 111, 0.4);
  background: rgba(255, 230, 230, 0.9);
  color: #832727;
  cursor: pointer;
  font: inherit;
  font-size: 1rem;
}

.dialog-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.5);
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
  gap: 8px;
}

.input-group span {
  font-size: 0.88rem;
  color: rgba(44, 23, 15, 0.72);
}

.input-group input {
  width: 100%;
  padding: 12px 14px;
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
  padding: 12px 14px;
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

.primary-btn,
.ghost-btn {
  padding: 10px 18px;
  border-radius: 999px;
  border: 0;
  cursor: pointer;
  font: inherit;
}

.primary-btn {
  background: var(--takeout-accent);
  color: white;
}

.ghost-btn {
  background: rgba(255, 255, 255, 0.9);
  border: 1px solid rgba(44, 23, 15, 0.14);
  color: #2c170f;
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

.muted {
  color: rgba(44, 23, 15, 0.6);
  margin: 0;
}
</style>
