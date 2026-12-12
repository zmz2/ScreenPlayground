<template>
  <main class="onboard-shell" data-testid="smart-home-onboarding-root">
    <!-- Toast Notification -->
    <div v-if="toastText" class="smart-toast" :class="`toast-${toastType}`">
      <span>{{ toastText }}</span>
    </div>

    <section class="onboard-hero">
      <div>
        <p class="eyebrow">Add Device</p>
        <h1>Add Device</h1>
        <p>After adding a new device to your home, the home page, room cards, and device statistics will update immediately.</p>
      </div>
      <div class="hero-actions">
        <button class="ghost-btn" type="button" @click="router.push('/apps/smart-home')">Back to Home</button>
        <button class="ghost-btn" type="button" @click="router.push('/apps/smart-home/automations')">Automation Rules</button>
        <button class="primary-btn" type="button" @click="startOnboarding">Rediscover Devices</button>
      </div>
    </section>

    <section class="dock-grid">
      <section class="method-card">
        <div class="section-head">
          <div>
            <p class="eyebrow">Step 1</p>
            <h2>Select Connection Method</h2>
          </div>
        </div>
        <div class="method-list">
          <button
            v-for="item in methods"
            :key="item.id"
            class="method-item"
            :class="{ active: method === item.id }"
            type="button"
            @click="method = item.id"
          >
            <strong>{{ item.title }}</strong>
            <span>{{ item.note }}</span>
          </button>
        </div>
        <button class="primary-btn" data-testid="smart-start-onboarding" type="button" @click="startOnboarding">Start Connection</button>
        <p v-if="startMessage" class="inline-note">{{ startMessage }}</p>
      </section>

      <section class="candidate-card">
        <div class="section-head">
          <div>
            <p class="eyebrow">Step 2</p>
            <h2>Select Device to Connect</h2>
          </div>
        </div>
        <article v-if="store.onboardingCandidates.length === 0" class="candidate-empty">
          <div class="empty-icon">📡</div>
          <p>No devices discovered yet</p>
          <small>Please start the connection process on the left to scan for devices on the network</small>
        </article>
        <div v-else class="candidate-list">
          <button
            v-for="candidate in store.onboardingCandidates"
            :key="candidate.id"
            class="candidate-item"
            :class="{ active: deviceId === candidate.id }"
            type="button"
            @click="deviceId = candidate.id"
          >
            <strong>{{ candidate.name }}</strong>
            <span>{{ candidate.type }} · {{ candidate.statusLine }}</span>
            <small>{{ candidate.matter ? 'Matter Supported' : 'Standard Connection' }}</small>
          </button>
        </div>
      </section>

      <section class="room-card">
        <div class="section-head">
          <div>
            <p class="eyebrow">Step 3</p>
            <h2>Which Room to Put It In</h2>
          </div>
        </div>
        <div class="candidate-list">
          <button
            v-for="room in store.rooms"
            :key="room.id"
            class="candidate-item"
            :class="{ active: roomId === room.id }"
            type="button"
            @click="roomId = room.id"
          >
            <strong>{{ room.name }}</strong>
            <span>{{ room.quickLine }}</span>
            <small>{{ room.note }}</small>
          </button>
        </div>
        <button
          class="primary-btn"
          data-testid="smart-complete-onboarding"
          :disabled="!deviceId || !roomId"
          type="button"
          @click="completeOnboarding"
        >
          Complete Setup
        </button>
        <p v-if="completedMessage" class="inline-note success-note">{{ completedMessage }}</p>
      </section>
    </section>
  </main>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useSmartHomeStore } from '@/apps/smart-home/stores/smartHome'

  const router = useRouter()
  const store = useSmartHomeStore()
  const method = ref('scan')
  const deviceId = ref('')
  const roomId = ref('')
  const startMessage = ref('')
  const completedMessage = ref('')
  const toastText = ref('')
  const toastType = ref('success')
  let toastTimer = null
  const methods = [
    { id: 'scan', title: 'Scan QR Code', note: 'Suitable for new devices, shortest process.' },
    { id: 'discover', title: 'Auto Discovery', note: 'Scan for connectable devices on the current home network.' },
    { id: 'manual', title: 'Manual Entry', note: 'Enter device code or manually fill in information.' },
  ]

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  async function startOnboarding () {
    try {
      const session = await store.startOnboarding(method.value)
      deviceId.value = store.onboardingCandidates[0]?.id || ''
      roomId.value = store.rooms[0]?.id || ''
      startMessage.value = `Connection process started: ${session?.method || method.value}`
      showToast('Device scan started', 'success')
    } catch (error) {
      showToast('Failed to start scan: ' + (error?.message || 'Unknown error'), 'error')
    }
  }

  async function completeOnboarding () {
    if (!deviceId.value) {
      showToast('Please select a device to connect first', 'error')
      return
    }
    if (!roomId.value) {
      showToast('Please select a target room first', 'error')
      return
    }
    const device = await store.completeOnboarding({
      method: method.value,
      deviceId: deviceId.value,
      roomId: roomId.value,
    })
    if (!device) {
      showToast('Device connection failed, please try again', 'error')
      return
    }
    showToast(`${device.name} has been successfully added!`, 'success')
    completedMessage.value = `${device.name} has been added to ${store.rooms.find(item => item.id === roomId.value)?.name || 'target room'}.`
    deviceId.value = store.onboardingCandidates[0]?.id || ''
  }

  onMounted(async () => {
    if (!store.sessionActive || store.rooms.length === 0) await store.startSession()
    store.setCurrentPane('onboarding')
    roomId.value = store.rooms[0]?.id || ''
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/smart-home')) {
      store.endSession()
    }
  })
</script>

<style scoped>
.onboard-shell {
  min-height: 100vh;
  padding: 28px;
  background: linear-gradient(180deg, #f4f8fb 0%, #f4efe7 100%);
  display: grid;
  gap: 18px;
}

.onboard-hero,
.method-card,
.candidate-card,
.room-card {
  border-radius: 28px;
  background: rgba(255, 255, 255, 0.95);
  border: 1px solid rgba(69, 92, 123, 0.12);
  box-shadow: 0 18px 40px rgba(32, 46, 72, 0.08);
}

.onboard-hero {
  padding: 24px;
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 16px;
}

.eyebrow {
  margin: 0 0 8px;
  font-size: 0.74rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(70, 92, 120, 0.68);
}

h1,
h2 {
  margin: 0;
}

p {
  margin: 10px 0 0;
  line-height: 1.55;
  color: rgba(41, 51, 64, 0.76);
}

.hero-actions,
.dock-grid,
.method-list,
.candidate-list,
.section-head {
  display: flex;
  gap: 12px;
}

.hero-actions,
.method-list,
.candidate-list {
  flex-wrap: wrap;
}

.section-head {
  justify-content: space-between;
  align-items: end;
}

.primary-btn,
.ghost-btn,
.method-item,
.candidate-item {
  border: 0;
  border-radius: 18px;
  padding: 12px 16px;
  font: inherit;
}

.primary-btn {
  background: #2e6287;
  color: #fff;
  cursor: pointer;
}

.ghost-btn {
  background: rgba(46, 98, 135, 0.1);
  color: #2e6287;
  cursor: pointer;
}

.dock-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

.method-card,
.candidate-card,
.room-card {
  padding: 22px;
  display: grid;
  gap: 16px;
}

.method-item,
.candidate-item {
  display: grid;
  gap: 6px;
  text-align: left;
  cursor: pointer;
  background: rgba(244, 247, 251, 0.92);
  color: #31506d;
}

.method-item.active,
.candidate-item.active {
  background: #2e6287;
  color: #fff;
}

.candidate-empty,
.inline-note {
  padding: 24px;
  border-radius: 16px;
  background: rgba(242, 247, 250, 0.94);
  color: rgba(40, 56, 71, 0.78);
  text-align: center;
}

.candidate-empty .empty-icon {
  font-size: 32px;
  margin-bottom: 8px;
}

.candidate-empty p {
  margin: 0 0 4px;
  font-size: 14px;
  font-weight: 600;
  color: rgba(40, 56, 71, 0.9);
}

.candidate-empty small {
  font-size: 12px;
  color: rgba(40, 56, 71, 0.6);
}

.success-note {
  background: rgba(236, 247, 241, 0.96);
  color: #22644d;
}

@media (max-width: 980px) {
  .onboard-hero,
  .dock-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 640px) {
  .onboard-shell {
    padding: 18px;
  }

  .onboard-hero,
  .method-card,
  .candidate-card,
  .room-card {
    padding: 18px;
  }
}

/* ===== Toast Notification ===== */
.smart-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 12px;
  font-size: 14px;
  font-weight: 600;
  animation: smart-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  text-align: center;
  max-width: 90vw;
}

.toast-success {
  background: linear-gradient(145deg, #2e8bc0 0%, #1a5f7a 100%);
  color: #fff;
  border: 1px solid rgba(46, 139, 192, 0.4);
}

.toast-error {
  background: linear-gradient(145deg, #c0392b 0%, #962d22 100%);
  color: #fff;
  border: 1px solid rgba(192, 57, 43, 0.4);
}

@keyframes smart-toast-in {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}
</style>
