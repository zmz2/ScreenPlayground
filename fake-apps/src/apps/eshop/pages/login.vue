<template>
  <div class="login-shell">
    <div class="login-card">
      <div class="login-header">
        <h1>Welcome to HaoShop</h1>
        <p>Discover great products and enjoy shopping</p>
      </div>

      <div v-if="!isRegister" class="login-form">
        <div class="form-group">
          <label>Phone Number</label>
          <input v-model="phone" maxlength="11" placeholder="Enter phone number" type="tel">
        </div>
        <div class="form-group">
          <label>Password</label>
          <input v-model="password" placeholder="Enter password" type="password">
        </div>
        <div class="form-group checkbox">
          <label><input v-model="remember" type="checkbox"> Remember Password</label>
        </div>
        <button class="login-btn" :disabled="!canLogin" @click="handleLogin">Login</button>
        <p class="switch-link">No account yet? <a href="#" @click.prevent="isRegister = true">Register now</a></p>
      </div>

      <div v-else class="login-form">
        <div class="form-group">
          <label>Phone Number</label>
          <input v-model="phone" maxlength="11" placeholder="Enter phone number" type="tel">
        </div>
        <div class="form-group">
          <label>Set Password</label>
          <input v-model="password" placeholder="Set password" type="password">
        </div>
        <div class="form-group">
          <label>Confirm Password</label>
          <input v-model="confirmPwd" placeholder="Enter password again" type="password">
        </div>
        <button class="login-btn" :disabled="!canRegister" @click="handleRegister">Register</button>
        <p class="switch-link">Already have an account? <a href="#" @click.prevent="isRegister = false">Back to login</a></p>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useEshopStore } from '@/apps/eshop/stores/eshop'

  const router = useRouter()
  const store = useEshopStore()
  const isRegister = ref(false)
  const phone = ref('')
  const password = ref('')
  const confirmPwd = ref('')
  const remember = ref(false)

  const canLogin = computed(() => phone.value.length === 11 && password.value.length >= 4)
  const canRegister = computed(() => phone.value.length === 11 && password.value.length >= 6 && password.value === confirmPwd.value)

  function handleLogin () {
    store.login(phone.value, password.value)
    router.push('/apps/eshop')
  }

  function handleRegister () {
    if (password.value !== confirmPwd.value) {
      store.showToast('Passwords do not match', 'error'); return
    }
    store.register(phone.value, password.value)
    router.push('/apps/eshop')
  }

  onMounted(() => {
    if (store.isLoggedIn) router.push('/apps/eshop')
  })
</script>

<style scoped>
.login-shell {
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(135deg, #ff6b6b 0%, #ee5a24 100%);
  padding: 20px;
}

.login-card {
  width: 100%;
  max-width: 400px;
  background: #fff;
  border-radius: 24px;
  padding: 40px 30px;
  box-shadow: 0 20px 60px rgba(0,0,0,0.15);
}

.login-header { text-align: center; margin-bottom: 30px; }
.login-header h1 { font-size: 1.6rem; color: #333; margin: 0 0 8px; }
.login-header p { color: #999; margin: 0; font-size: 0.9rem; }

.form-group { margin-bottom: 16px; }
.form-group label { display: block; font-size: 0.85rem; color: #666; margin-bottom: 6px; }
.form-group input[type="text"],
.form-group input[type="tel"],
.form-group input[type="password"] {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid #e0e0e0;
  border-radius: 12px;
  font-size: 1rem;
  box-sizing: border-box;
  outline: none;
  transition: border-color 0.2s;
}
.form-group input:focus { border-color: #ee5a24; }
.form-group.checkbox label { display: flex; align-items: center; gap: 8px; cursor: pointer; }

.login-btn {
  width: 100%;
  padding: 14px;
  border: none;
  border-radius: 12px;
  background: linear-gradient(135deg, #ff6b6b, #ee5a24);
  color: #fff;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  margin-top: 10px;
}
.login-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.switch-link { text-align: center; margin-top: 20px; font-size: 0.85rem; color: #999; }
.switch-link a { color: #ee5a24; text-decoration: none; }
</style>
