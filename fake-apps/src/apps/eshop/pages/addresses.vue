<template>
  <div class="addresses-page">
    <header class="ap-header">
      <button class="back-btn" @click="router.back()">‹</button>
      <h2>Address Management</h2>
    </header>

    <div class="address-list">
      <div v-for="addr in store.addresses" :key="addr.id" class="address-card" :class="{ default: addr.isDefault }">
        <div class="addr-info">
          <span class="addr-name">{{ addr.name }}</span>
          <span class="addr-phone">{{ addr.phone }}</span>
          <span v-if="addr.isDefault" class="default-tag">Default</span>
        </div>
        <p>{{ addr.province }}{{ addr.city }}{{ addr.district }}{{ addr.detail }}</p>
        <div class="addr-actions">
          <button class="addr-btn" @click="editAddr(addr)">Edit</button>
          <button class="addr-btn del" @click="store.deleteAddress(addr.id)">Delete</button>
          <button v-if="!addr.isDefault" class="addr-btn" @click="store.setDefaultAddress(addr.id)">Set as Default</button>
        </div>
      </div>
    </div>

    <p v-if="store.addresses.length === 0" class="empty-tip">No delivery addresses yet</p>

    <!-- Add/Edit form -->
    <div v-if="showForm" class="form-overlay">
      <div class="form-card">
        <h3>{{ editing ? 'Edit Address' : 'Add Address' }}</h3>
        <input v-model="form.name" placeholder="Recipient name">
        <input v-model="form.phone" maxlength="11" placeholder="Phone number">
        <input v-model="form.province" placeholder="Province">
        <input v-model="form.city" placeholder="City">
        <input v-model="form.district" placeholder="District/County">
        <input v-model="form.detail" placeholder="Detailed address">
        <label><input v-model="form.isDefault" type="checkbox"> Set as default address</label>
        <div class="form-btns">
          <button class="form-cancel" @click="showForm = false">Cancel</button>
          <button class="form-submit" @click="submitAddr">Save</button>
        </div>
      </div>
    </div>

    <button class="add-btn" @click="openAdd">+ Add New Address</button>
  </div>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useEshopStore } from '@/apps/eshop/stores/eshop'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const store = useEshopStore()
  const showForm = ref(false)
  const editing = ref(false)
  const editId = ref('')
  const form = ref({ name: '', phone: '', province: '', city: '', district: '', detail: '', isDefault: false })

  function openAdd () {
    editing.value = false
    editId.value = ''
    form.value = { name: '', phone: '', province: '', city: '', district: '', detail: '', isDefault: store.addresses.length === 0 }
    showForm.value = true
  }
  function editAddr (addr) {
    editing.value = true
    editId.value = addr.id
    form.value = { ...addr }
    showForm.value = true
  }
  function submitAddr () {
    if (!form.value.name || !form.value.phone) return
    const wasDefault = form.value.isDefault
    if (editing.value) {
      store.updateAddress(editId.value, form.value)
      if (wasDefault) {
        eventBus.emit('apps:eshop:set_default_address', { action: 'set_default_address' })
      }
    } else {
      store.addAddress(form.value)
      if (wasDefault) {
        eventBus.emit('apps:eshop:set_default_address', { action: 'set_default_address' })
      }
    }
    showForm.value = false
  }

  onMounted(() => {
    store.initApp()
  })
</script>

<style scoped>
.addresses-page { min-height: 100vh; background: #f5f5f5; padding-bottom: 60px; }
.ap-header { display: flex; align-items: center; gap: 10px; padding: 12px 14px; background: #fff; }
.back-btn { width: 32px; height: 32px; border-radius: 999px; background: #f0f0f0; border: none; font-size: 20px; cursor: pointer; }
.ap-header h2 { margin: 0; font-size: 1.1rem; }

.address-list { padding: 8px; }
.address-card { background: #fff; border-radius: 12px; padding: 14px; margin-bottom: 8px; border-left: 3px solid transparent; }
.address-card.default { border-left-color: #ee5a24; }
.addr-info { display: flex; align-items: center; gap: 8px; margin-bottom: 6px; }
.addr-name { font-weight: 600; font-size: 0.92rem; }
.addr-phone { font-size: 0.85rem; color: #666; }
.default-tag { background: #ee5a24; color: #fff; font-size: 0.7rem; padding: 1px 6px; border-radius: 999px; }
.address-card p { margin: 0; font-size: 0.85rem; color: #666; line-height: 1.5; }
.addr-actions { display: flex; gap: 10px; margin-top: 8px; }
.addr-btn { border: 1px solid #e0e0e0; background: #fff; padding: 5px 12px; border-radius: 8px; font-size: 0.8rem; cursor: pointer; }
.addr-btn.del { color: #e74c3c; }

.empty-tip { text-align: center; padding: 40px; color: #999; }

.add-btn { position: fixed; bottom: 14px; left: 50%; transform: translateX(-50%); padding: 12px 30px; background: linear-gradient(135deg, #ff6b6b, #ee5a24); color: #fff; border: none; border-radius: 999px; font-size: 0.95rem; font-weight: 600; cursor: pointer; box-shadow: 0 4px 16px rgba(238,90,36,0.3); }

.form-overlay { position: fixed; inset: 0; background: rgba(0,0,0,0.4); display: flex; align-items: flex-end; z-index: 200; }
.form-card { background: #fff; width: 100%; border-radius: 20px 20px 0 0; padding: 20px; }
.form-card h3 { margin: 0 0 14px; font-size: 1.05rem; }
.form-card input { width: 100%; padding: 10px; border: 1px solid #e0e0e0; border-radius: 8px; font-size: 0.9rem; margin-bottom: 8px; box-sizing: border-box; }
.form-card label { display: flex; align-items: center; gap: 8px; font-size: 0.85rem; margin-bottom: 12px; }
.form-btns { display: flex; gap: 10px; }
.form-btns button { flex: 1; padding: 12px; border-radius: 12px; font-size: 0.9rem; cursor: pointer; font-weight: 600; }
.form-cancel { background: #f0f0f0; border: none; }
.form-submit { background: #ee5a24; color: #fff; border: none; }
</style>
