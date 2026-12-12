<template>
  <div class="profile-edit-page">
    <header class="pe-header">
      <button class="back-btn" @click="router.back()">‹</button>
      <h2>Profile</h2>
    </header>

    <div v-if="store.isLoggedIn" class="pe-form">
      <div class="form-group">
        <label>Nickname</label>
        <input v-model="form.nickname" placeholder="Enter nickname">
      </div>
      <div class="form-group">
        <label>Gender</label>
        <div class="radio-group">
          <span :class="{ active: form.gender === 'male' }" @click="form.gender = 'male'">👨 Male</span>
          <span :class="{ active: form.gender === 'female' }" @click="form.gender = 'female'">👩 Female</span>
          <span :class="{ active: form.gender === 'other' }" @click="form.gender = 'other'">🧑 Private</span>
        </div>
      </div>
      <div class="form-group">
        <label>Birthday</label>
        <input v-model="form.birthday" type="date">
      </div>

      <button class="save-btn" @click="save">Save Changes</button>
    </div>

    <p v-else class="empty-tip">Please log in first to view profile</p>
  </div>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useEshopStore } from '@/apps/eshop/stores/eshop'

  const router = useRouter()
  const store = useEshopStore()
  const form = ref({ nickname: '', gender: '', birthday: '' })

  function save () {
    store.updateProfile(form.value)
    router.back()
  }

  onMounted(() => {
    store.initApp()
    if (store.user) {
      form.value = { nickname: store.user.nickname || '', gender: store.user.gender || '', birthday: store.user.birthday || '' }
    }
  })
</script>

<style scoped>
.profile-edit-page { min-height: 100vh; background: #f5f5f5; }
.pe-header { display: flex; align-items: center; gap: 10px; padding: 12px 14px; background: #fff; }
.back-btn { width: 32px; height: 32px; border-radius: 999px; background: #f0f0f0; border: none; font-size: 20px; cursor: pointer; }
.pe-header h2 { margin: 0; font-size: 1.1rem; }

.pe-form { padding: 16px; }
.form-group { margin-bottom: 18px; }
.form-group label { display: block; font-size: 0.85rem; color: #666; margin-bottom: 8px; }
.form-group input { width: 100%; padding: 10px; border: 1px solid #e0e0e0; border-radius: 8px; font-size: 0.9rem; box-sizing: border-box; }
.radio-group { display: flex; gap: 12px; }
.radio-group span { padding: 10px 18px; border: 1px solid #e0e0e0; border-radius: 12px; cursor: pointer; font-size: 0.9rem; }
.radio-group span.active { border-color: #ee5a24; background: #fff0eb; }
.save-btn { width: 100%; padding: 14px; background: linear-gradient(135deg, #ff6b6b, #ee5a24); color: #fff; border: none; border-radius: 12px; font-size: 1rem; font-weight: 600; cursor: pointer; }
.empty-tip { text-align: center; padding: 40px; color: #999; }
</style>
