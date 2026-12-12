<template>
  <v-container class="home-page py-6" data-testid="smart-home-root">
    <section class="home-header">
      <div>
        <p class="eyebrow">Current Household</p>
        <h1>{{ householdLabel }}</h1>
        <p class="subtitle">{{ focusAlertLine }} · Online {{ store.homeSummary.onlineDeviceCount }}/{{ store.homeSummary.deviceTotal }} Devices</p>
      </div>
      <div class="header-actions">
        <v-btn
          color="secondary"
          data-testid="smart-home-open-history"
          size="small"
          variant="text"
          @click="router.push('/apps/smart-home/history')"
        >
          Activity Feed
        </v-btn>
      </div>
    </section>

    <v-alert v-if="store.error" class="mt-3" type="error" variant="tonal">{{ store.error }}</v-alert>

    <v-alert
      v-if="store.lastActionText"
      class="mt-3"
      data-testid="smart-home-last-action"
      type="success"
      variant="tonal"
    >
      {{ store.lastActionText }}
    </v-alert>

    <section class="summary-grid mt-4">
      <article class="summary-card">
        <p class="label">Household Profile</p>
        <strong data-testid="smart-home-session-tag">{{ store.sessionMeta.sessionTag || 'Today\'s Profile' }}</strong>
        <span data-testid="smart-home-household-label">{{ householdLabel }}</span>
      </article>
      <article class="summary-card">
        <p class="label">Pending Alerts</p>
        <strong data-testid="smart-home-alert-summary">{{ store.unresolvedAlertCount }}</strong>
        <span>{{ focusAlertLine }}</span>
      </article>
      <article class="summary-card">
        <p class="label">Current Energy</p>
        <strong data-testid="smart-home-energy-summary">{{ store.homeSummary.energyNow }}</strong>
        <span>Online {{ store.homeSummary.onlineDeviceCount }}/{{ store.homeSummary.deviceTotal }} Devices</span>
      </article>
    </section>

    <section class="main-grid mt-4">
      <article class="rooms-panel">
        <div class="panel-head">
          <div>
            <p class="label">Room List</p>
            <h2>Room Status Overview</h2>
          </div>
          <div class="panel-actions">
            <v-btn color="primary" size="small" variant="tonal" @click="showRoomDialog = true">Add Room</v-btn>
            <v-btn color="secondary" size="small" variant="text" @click="router.push('/apps/smart-home/alerts')">Alerts</v-btn>
            <v-btn color="secondary" size="small" variant="text" @click="router.push('/apps/smart-home/automations')">Automations</v-btn>
          </div>
        </div>

        <div class="room-list">
          <div
            v-for="room in store.rooms"
            :key="room.id"
            class="room-item"
            :class="{ active: room.id === store.selectedRoomId }"
            :data-testid="`smart-room-entry-${room.id}`"
          >
            <div class="room-content" @click="openRoom(room.id)">
              <strong>{{ room.name }}</strong>
              <p>{{ room.quickLine }}</p>
              <small>{{ room.note }}</small>
            </div>
            <div class="room-tags">
              <span>{{ room.alertCount }} Alerts</span>
              <span>{{ room.energyNow }} W</span>
            </div>
            <div class="room-actions">
              <v-btn size="x-small" variant="text" @click="editRoom(room)">Edit</v-btn>
              <v-btn color="error" size="x-small" variant="text" @click="deleteRoom(room.id)">Delete</v-btn>
            </div>
          </div>
        </div>
      </article>

      <article class="management-panel" data-testid="smart-home-management">
        <p class="label">Quick Management</p>
        <h3>Devices, Scenes & Automations</h3>

        <div class="management-section">
          <div class="section-head">
            <h4>Current Scenes</h4>
            <v-btn size="x-small" variant="text" @click="showSceneDialog = true">Add</v-btn>
          </div>
          <div class="scene-list">
            <div
              v-for="scene in store.scenes.slice(0, 4)"
              :key="scene.id"
              class="scene-item"
              :class="{ active: scene.id === store.activeSceneId }"
            >
              <span @click="store.applyScene(scene.id)">{{ scene.name }}</span>
              <div>
                <v-btn size="x-small" variant="text" @click="editScene(scene)">Edit</v-btn>
                <v-btn color="error" size="x-small" variant="text" @click="store.deleteScene(scene.id)">Delete</v-btn>
              </div>
            </div>
          </div>
        </div>

        <div class="management-section">
          <div class="section-head">
            <h4>Online Devices</h4>
            <v-btn size="x-small" variant="text" @click="showDeviceDialog = true">Add</v-btn>
          </div>
          <div class="device-list">
            <div
              v-for="device in store.devices.slice(0, 5)"
              :key="device.id"
              class="device-item"
            >
              <div class="device-info">
                <span>{{ device.name }}</span>
                <small>{{ device.roomName }} · {{ device.typeLabel || device.type }}</small>
              </div>
              <div class="device-actions">
                <v-btn size="x-small" variant="text" @click="editDevice(device)">Edit</v-btn>
                <v-btn color="error" size="x-small" variant="text" @click="deleteDevice(device.id)">Delete</v-btn>
              </div>
            </div>
          </div>
          <div v-if="store.devices.length > 5" class="device-count">
            Online {{ store.homeSummary.onlineDeviceCount }}/{{ store.homeSummary.deviceTotal }} devices (showing first 5)
          </div>
        </div>

        <div class="management-section">
          <div class="section-head">
            <h4>Automation Rules</h4>
            <v-btn size="x-small" variant="text" @click="router.push('/apps/smart-home/automations')">Manage</v-btn>
          </div>
          <div class="automation-list">
            <div
              v-for="auto in store.automations.slice(0, 3)"
              :key="auto.id"
              class="automation-item"
            >
              <span>{{ auto.trigger }}</span>
              <v-btn size="x-small" variant="text" @click="router.push('/apps/smart-home/automations')">Details</v-btn>
            </div>
          </div>
        </div>

        <div class="focus-metrics mt-4">
          <div>
            <span>Rooms</span>
            <strong>{{ store.rooms.length }}</strong>
          </div>
          <div>
            <span>Alerts</span>
            <strong>{{ store.unresolvedAlertCount }}</strong>
          </div>
          <div>
            <span>Energy</span>
            <strong>{{ store.homeSummary.energyNow }}W</strong>
          </div>
        </div>
      </article>
    </section>

    <v-dialog v-model="showRoomDialog" max-width="480">
      <v-card>
        <v-card-title>{{ editingRoom ? 'Edit Room' : 'Add Room' }}</v-card-title>
        <v-card-text>
          <v-text-field v-model="roomForm.name" label="Room Name" required />
          <v-text-field v-model="roomForm.alias" label="Room Alias" />
          <v-textarea v-model="roomForm.note" label="Note" rows="2" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="closeRoomDialog">Cancel</v-btn>
          <v-btn color="primary" @click="saveRoom">Save</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="showDeviceDialog" max-width="480">
      <v-card>
        <v-card-title>{{ editingDevice ? 'Edit Device' : 'Add Device' }}</v-card-title>
        <v-card-text>
          <v-text-field v-model="deviceForm.name" label="Device Name" required />
          <v-select v-model="deviceForm.type" :items="deviceTypes" label="Device Type" />
          <v-select v-model="deviceForm.roomId" :items="store.rooms.map(r => ({ title: r.name, value: r.id }))" label="Assign to Room" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="closeDeviceDialog">Cancel</v-btn>
          <v-btn color="primary" @click="saveDevice">{{ editingDevice ? 'Save' : 'Add' }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="showSceneDialog" max-width="480">
      <v-card>
        <v-card-title>Add Scene</v-card-title>
        <v-card-text>
          <v-text-field v-model="sceneForm.name" label="Scene Name" required />
          <v-select v-model="sceneForm.mood" :items="['focus', 'relax', 'cinema', 'reading', 'sleep', 'away']" label="Mood" />
        </v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="showSceneDialog = false">Cancel</v-btn>
          <v-btn color="primary" @click="saveScene">Add</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="showDeleteConfirm" max-width="400">
      <v-card>
        <v-card-title>Confirm Delete</v-card-title>
        <v-card-text>{{ deleteMessage }}</v-card-text>
        <v-card-actions>
          <v-spacer />
          <v-btn variant="text" @click="showDeleteConfirm = false">Cancel</v-btn>
          <v-btn color="error" @click="confirmDelete">Delete</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Task Actions Panel (fixed, collapsible) -->
    <div v-if="debugTaskActions" class="sh-task-panel">
      <button type="button" class="sh-task-toggle" data-testid="sh-task-toggle" @click="taskPanelOpen = !taskPanelOpen">
        {{ taskPanelOpen ? 'Hide' : 'Show' }} Task Actions
      </button>
      <div v-if="taskPanelOpen" class="sh-task-groups">
        <div class="sh-task-group">
          <p class="sh-task-group-label">Navigation & Home</p>
          <div class="sh-task-btns">
            <button type="button" class="sh-task-btn" data-testid="sh-act-navigate-to-home" @click="store.navigateToHome()">Navigate Home</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-navigate-to-alerts" @click="store.navigateToAlerts()">Navigate Alerts</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-navigate-to-automations" @click="store.navigateToAutomations()">Navigate Automations</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-check-current-energy-mode" @click="store.checkCurrentEnergyMode()">Check Energy Mode</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-view-usage-insights" @click="store.viewUsageInsights()">View Insights</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-view-device-health" @click="store.viewDeviceHealth()">View Health</button>
          </div>
        </div>

        <div class="sh-task-group">
          <p class="sh-task-group-label">Room & Device</p>
          <div class="sh-task-btns">
            <button type="button" class="sh-task-btn" data-testid="sh-act-identify-room-with-most-devices" @click="store.identifyRoomWithMostDevices()">Identify Most Devices</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-select-room-with-most-devices" @click="store.selectRoomWithMostDevices()">Select Most Devices Room</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-toggle-first-off-device" @click="store.toggleFirstOffDevice()">Toggle First Off Device</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-select-first-device" @click="store.selectFirstDevice()">Select First Device</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-set-first-device-level-75" @click="store.setFirstDeviceLevel75()">Set Level 75</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-identify-room-with-most-active-devices" @click="store.identifyRoomWithMostActiveDevices()">Identify Most Active</button>
          </div>
        </div>

        <div class="sh-task-group">
          <p class="sh-task-group-label">Scenes</p>
          <div class="sh-task-btns">
            <button type="button" class="sh-task-btn" data-testid="sh-act-identify-largest-scene" @click="store.identifyLargestScene()">Identify Largest Scene</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-apply-largest-scene" @click="store.applyLargestScene()">Apply Largest Scene</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-apply-first-inactive-scene" @click="store.applyFirstInactiveScene()">Apply Inactive Scene</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-verify-device-states" @click="store.verifyDeviceStates()">Verify States</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-report-energy-after-scene" @click="store.reportEnergyAfterScene()">Report Energy</button>
          </div>
        </div>

        <div class="sh-task-group">
          <p class="sh-task-group-label">Energy & Alerts</p>
          <div class="sh-task-btns">
            <button type="button" class="sh-task-btn" data-testid="sh-act-toggle-energy-mode-opposite" @click="store.toggleEnergyModeOpposite()">Toggle Energy Mode</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-toggle-energy-saving-mode" @click="store.toggleEnergySavingMode()">Energy Saving Mode</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-detect-energy-spike" @click="store.detectEnergySpike()">Detect Spike</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-identify-highest-severity-alert" @click="store.identifyHighestSeverityAlert()">Identify High Alert</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-resolve-highest-severity-alert" @click="store.resolveHighestSeverityAlert()">Resolve High Alert</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-apply-energy-recommendation" @click="store.applyEnergyRecommendation()">Apply Rec</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-report-results" @click="store.reportResults({})">Report Results</button>
          </div>
        </div>

        <div class="sh-task-group">
          <p class="sh-task-group-label">Batch & Automation</p>
          <div class="sh-task-btns">
            <button type="button" class="sh-task-btn" data-testid="sh-act-batch-toggle-room-most-active-off" @click="store.batchToggleRoomWithMostActiveDevicesOff()">Batch Off Most Active</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-batch-toggle-room-most-devices-off" @click="store.batchToggleRoomWithMostDevicesOff()">Batch Off Most Devices</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-identify-first-template" @click="store.identifyFirstTemplate()">Identify Template</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-apply-first-template" @click="store.applyFirstTemplate()">Apply Template</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-dry-run-first-automation" @click="store.dryRunFirstAutomation()">Dry Run</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-apply-template-and-toggle" @click="store.applyTemplateAndToggle(store.templates[0]?.id || '')">Template+Toggle</button>
          </div>
        </div>

        <div class="sh-task-group">
          <p class="sh-task-group-label">Hard Task Actions</p>
          <div class="sh-task-btns">
            <button type="button" class="sh-task-btn" data-testid="sh-act-calculate-original-energy" @click="store.calculateOriginalEnergy()">Calc Original Energy</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-identify-highest-energy-room" @click="store.identifyHighestEnergyRoom()">Identify High Energy Room</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-detect-and-toggle-spike-device" @click="store.detectAndToggleSpikeDevice()">Detect+Toggle Spike</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-view-insights-and-resolve-conflicts" @click="store.viewInsightsAndResolveConflicts()">Insights+Conflicts</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-save-checkpoint-and-report" @click="store.saveCheckpointAndReport()">Checkpoint+Report</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-identify-lowest-permission-member" @click="store.identifyLowestPermissionMember()">Identify Low Member</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-upgrade-lowest-permission-member" @click="store.upgradeLowestPermissionMember()">Upgrade Member</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-identify-highest-power-device" @click="store.identifyHighestPowerDevice()">Identify High Power</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-update-highest-power-device-privacy-strict" @click="store.updateHighestPowerDevicePrivacyStrict()">Privacy Strict</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-maintenance-and-health-check-offline" @click="store.maintenanceAndHealthCheckOfflineDevice()">Maintenance+Health</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-view-audit-log-and-report" @click="store.viewAuditLogAndReport()">Audit Log</button>
          </div>
        </div>

        <div class="sh-task-group">
          <p class="sh-task-group-label">CRUD & Setup</p>
          <div class="sh-task-btns">
            <button type="button" class="sh-task-btn" data-testid="sh-act-add-room" @click="store.addRoom({ name: 'New Room ' + Date.now() })">Add Room</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-add-room-study" @click="store.addRoomStudy()">Add Study Room</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-add-light-device-to-last-room" @click="store.addLightDeviceToLastRoom()">Add Light to Last</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-add-device-and-configure" @click="store.addDeviceAndConfigure({ name: 'New Light', type: 'light', level: 80, on: true })">Add+Config Device</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-create-scene" @click="store.createScene({ name: 'New Scene ' + Date.now() })">Create Scene</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-create-custom-automation-default" @click="store.createCustomAutomationDefault()">Create Custom Auto</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-save-default-automation" @click="store.saveDefaultAutomation()">Save Default Auto</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-save-default-schedule" @click="store.saveDefaultSchedule()">Save Schedule</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-set-maintenance-reminder-first" @click="store.setMaintenanceReminderForFirstDevice()">Set Reminder</button>
            <button type="button" class="sh-task-btn" data-testid="sh-act-save-checkpoint-and-validate" @click="store.saveCheckpointAndValidate()">Checkpoint+Validate</button>
          </div>
        </div>
      </div>
    </div>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, reactive, ref } from 'vue'
  import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
  import { useSmartHomeStore } from '@/apps/smart-home/stores/smartHome'

  const store = useSmartHomeStore()
  const taskPanelOpen = ref(false)
  const router = useRouter()
  const route = useRoute()
  const debugTaskActions = computed(() => String(route.query.debug_task_actions || '') === '1')

  const householdLabel = computed(() => String(store.sessionMeta.householdLabel || '').trim() || 'My Home')
  const focusAlertLine = computed(() => {
    const alert = store.selectedAlert
    if (!alert || alert.status === 'resolved') return 'No high-priority alerts'
    return `${alert.roomName} · ${alert.deviceName}`
  })

  // === Room Management ===
  const showRoomDialog = ref(false)
  const editingRoom = ref(null)
  const roomForm = reactive({ name: '', alias: '', note: '' })

  function openRoom (roomId = '') {
    if (!roomId) return
    store.selectRoom(roomId)
    router.push(`/apps/smart-home/room/${roomId}`)
  }

  function editRoom (room) {
    editingRoom.value = room
    roomForm.name = room.name
    roomForm.alias = room.alias
    roomForm.note = room.note
    showRoomDialog.value = true
  }

  function saveRoom () {
    if (!roomForm.name) return
    if (editingRoom.value) {
      store.updateRoom(editingRoom.value.id, { ...roomForm })
    } else {
      store.addRoom({ ...roomForm })
    }
    closeRoomDialog()
  }

  function deleteRoom (roomId) {
    const room = store.rooms.find(r => r.id === roomId)
    if (!room) return
    pendingDeleteId.value = roomId
    deleteMessage.value = `Are you sure you want to delete Room "${room.name}" and all its Devices?`
    deleteTargetType.value = 'room'
    showDeleteConfirm.value = true
  }

  function closeRoomDialog () {
    showRoomDialog.value = false
    editingRoom.value = null
    roomForm.name = ''
    roomForm.alias = ''
    roomForm.note = ''
  }

  // === Device Management ===
  const showDeviceDialog = ref(false)
  const editingDevice = ref(null)
  const deviceForm = reactive({ name: '', type: 'light', roomId: '' })
  const deviceTypes = [
    { title: 'Light', value: 'light' },
    { title: 'Air Conditioner', value: 'ac' },
    { title: 'Curtain', value: 'curtain' },
    { title: 'Door Lock', value: 'lock' },
    { title: 'Sensor', value: 'sensor' },
    { title: 'Humidifier', value: 'humidifier' },
    { title: 'Fan', value: 'fan' },
    { title: 'TV', value: 'tv' },
  ]

  function editDevice (device) {
    editingDevice.value = device
    deviceForm.name = device.name
    deviceForm.type = device.type
    deviceForm.roomId = device.roomId
    showDeviceDialog.value = true
  }

  function saveDevice () {
    if (!deviceForm.name) return
    if (editingDevice.value) {
      store.updateDevice(editingDevice.value.id, { ...deviceForm })
    } else {
      store.addDevice({ ...deviceForm })
    }
    closeDeviceDialog()
  }

  function deleteDevice (deviceId) {
    const device = store.devices.find(d => d.id === deviceId)
    if (!device) return
    pendingDeleteId.value = deviceId
    deleteMessage.value = `Are you sure you want to delete Device "${device.name}"?`
    deleteTargetType.value = 'device'
    showDeleteConfirm.value = true
  }

  function closeDeviceDialog () {
    showDeviceDialog.value = false
    editingDevice.value = null
    deviceForm.name = ''
    deviceForm.type = 'light'
    deviceForm.roomId = ''
  }

  // === Scene Management ===
  const showSceneDialog = ref(false)
  const editingScene = ref(null)
  const sceneForm = reactive({ name: '', mood: 'focus' })

  function editScene (scene) {
    editingScene.value = scene
    sceneForm.name = scene.name
    sceneForm.mood = scene.mood
    showSceneDialog.value = true
  }

  function saveScene () {
    if (!sceneForm.name) return
    if (editingScene.value) {
      store.updateScene(editingScene.value.id, { ...sceneForm })
    } else {
      store.applyScene('new')
    }
    closeSceneDialog()
  }

  function closeSceneDialog () {
    showSceneDialog.value = false
    editingScene.value = null
    sceneForm.name = ''
    sceneForm.mood = 'focus'
  }

  // === Delete Confirmation ===
  const showDeleteConfirm = ref(false)
  const pendingDeleteId = ref('')
  const deleteMessage = ref('')
  const deleteTargetType = ref('')

  function confirmDelete () {
    switch (deleteTargetType.value) {
      case 'room': {
        store.deleteRoom(pendingDeleteId.value)

        break
      }
      case 'device': {
        store.deleteDevice(pendingDeleteId.value)

        break
      }
      case 'scene': {
        store.deleteScene(pendingDeleteId.value)

        break
      }
    // No default
    }
    showDeleteConfirm.value = false
    pendingDeleteId.value = ''
    deleteMessage.value = ''
    deleteTargetType.value = ''
  }

  onMounted(async () => {
    if (!store.sessionActive || store.rooms.length === 0) await store.startSession()
    store.setCurrentPane('home')
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/smart-home')) {
      store.endSession()
    }
  })
</script>

<style scoped>
.home-page {
  max-width: 1180px;
}

.home-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px;
  flex-wrap: wrap;
}

.eyebrow,
.label {
  margin: 0;
  font-size: 0.72rem;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: rgba(32, 70, 63, 0.7);
}

h1,
h2,
h3 {
  margin: 6px 0 0;
  color: rgba(19, 41, 37, 0.92);
}

.subtitle {
  margin: 8px 0 0;
  color: rgba(30, 50, 46, 0.72);
}

.header-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.summary-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

.summary-card {
  border-radius: 18px;
  padding: 14px;
  border: 1px solid rgba(24, 70, 61, 0.14);
  background: linear-gradient(180deg, rgba(252, 254, 253, 0.98), rgba(242, 248, 246, 0.96));
  display: grid;
  gap: 6px;
}

.summary-card strong {
  font-size: 1.24rem;
  color: rgba(17, 54, 48, 0.92);
}

.summary-card span {
  color: rgba(35, 58, 54, 0.74);
}

.main-grid {
  display: grid;
  grid-template-columns: 1.3fr 0.95fr;
  gap: 12px;
}

.rooms-panel,
.focus-panel,
.activity-panel {
  border-radius: 20px;
  border: 1px solid rgba(19, 66, 57, 0.14);
  background: rgba(255, 255, 255, 0.94);
  box-shadow: 0 14px 32px rgba(19, 47, 42, 0.08);
  padding: 14px;
}

.panel-head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 10px;
}

.panel-head h2 {
  font-size: 1.12rem;
}

.room-list {
  margin-top: 12px;
  display: grid;
  gap: 10px;
}

.room-item {
  width: 100%;
  border: 1px solid rgba(24, 74, 65, 0.12);
  border-radius: 14px;
  background: rgba(246, 250, 249, 0.92);
  padding: 12px;
  text-align: left;
  display: flex;
  justify-content: space-between;
  gap: 10px;
  cursor: pointer;
}

.room-item.active {
  border-color: rgba(27, 109, 94, 0.42);
  box-shadow: 0 10px 24px rgba(31, 111, 95, 0.16);
}

.room-content {
  flex: 1;
  cursor: pointer;
}

.room-content:hover strong {
  color: #1b6d5e;
}

.room-actions {
  display: flex;
  gap: 4px;
  align-items: center;
}

.panel-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

/* Management Panel */
.management-panel {
  padding: 14px;
}

.management-section {
  margin-top: 14px;
  padding: 10px;
  border-radius: 12px;
  background: rgba(242, 247, 245, 0.9);
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 8px;
}

.section-head h4 {
  margin: 0;
  font-size: 0.9rem;
  color: rgba(19, 46, 40, 0.92);
}

.scene-list {
  display: grid;
  gap: 6px;
}

.scene-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.8);
  cursor: pointer;
}

.scene-item:hover {
  background: rgba(27, 109, 94, 0.08);
}

.scene-item.active {
  background: rgba(27, 109, 94, 0.15);
}

.scene-item span {
  font-size: 0.85rem;
  color: rgba(19, 46, 40, 0.85);
}

.device-count {
  font-size: 0.85rem;
  color: rgba(31, 56, 52, 0.74);
}

.device-list {
  margin-top: 8px;
  display: grid;
  gap: 6px;
}

.device-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.8);
  gap: 10px;
}

.device-info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.device-info span {
  font-size: 0.85rem;
  color: rgba(19, 46, 40, 0.85);
}

.device-info small {
  font-size: 0.75rem;
  color: rgba(31, 56, 52, 0.65);
}

.device-actions {
  display: flex;
  gap: 4px;
  align-items: center;
}

.automation-list {
  display: grid;
  gap: 6px;
}

.automation-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.8);
}

.automation-item span {
  font-size: 0.85rem;
  color: rgba(19, 46, 40, 0.85);
}

.mt-4 {
  margin-top: 16px;
}

.room-item strong {
  color: rgba(19, 46, 40, 0.92);
}

.room-item p,
.room-item small {
  margin: 6px 0 0;
  color: rgba(31, 56, 52, 0.74);
  line-height: 1.4;
}

.room-tags {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  color: rgba(33, 71, 64, 0.76);
  font-size: 0.82rem;
}

.focus-quick-btn {
  margin-top: 8px;
  padding: 6px 12px;
  border-radius: 8px;
  background: rgba(31, 122, 90, 0.12);
  border: 1px solid rgba(31, 122, 90, 0.3);
  color: #1f7a5a;
  font-size: 0.78rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;
}

.focus-quick-btn:hover {
  background: rgba(31, 122, 90, 0.2);
  transform: scale(1.02);
}

.focus-panel p {
  margin: 8px 0 0;
  color: rgba(28, 52, 48, 0.72);
}

.focus-metrics {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.focus-metrics > div {
  border-radius: 12px;
  background: rgba(242, 247, 245, 0.95);
  padding: 10px;
}

.focus-metrics span {
  display: block;
  color: rgba(35, 63, 58, 0.66);
  font-size: 0.76rem;
}

.focus-metrics strong {
  display: block;
  margin-top: 4px;
  color: rgba(20, 52, 47, 0.92);
}

.focus-actions {
  margin-top: 12px;
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.activity-list {
  margin-top: 12px;
  display: grid;
  gap: 8px;
}

.activity-item {
  border-radius: 12px;
  background: rgba(243, 248, 247, 0.9);
  padding: 10px;
  display: flex;
  justify-content: space-between;
  gap: 10px;
  color: rgba(31, 57, 52, 0.78);
}

.activity-item span {
  font-size: 0.8rem;
  color: rgba(43, 68, 63, 0.62);
}

.empty-state {
  margin: 0;
  color: rgba(36, 62, 58, 0.58);
}

@media (max-width: 1080px) {
  .summary-grid {
    grid-template-columns: 1fr;
  }

  .main-grid {
    grid-template-columns: 1fr;
  }
}

.sh-task-panel {
  position: fixed;
  bottom: 16px;
  right: 16px;
  z-index: 9999;
  max-width: 520px;
  max-height: 70vh;
  overflow-y: auto;
  background: rgba(255, 255, 255, 0.98);
  border-radius: 12px;
  box-shadow: 0 4px 24px rgba(0, 0, 0, 0.18);
  padding: 8px;
}

.sh-task-toggle {
  display: block;
  width: 100%;
  padding: 8px 12px;
  background: #1f6f5f;
  color: #fff;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-size: 0.85rem;
  font-weight: 600;
}

.sh-task-groups {
  margin-top: 8px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.sh-task-group {
  background: rgba(242, 247, 245, 0.9);
  border-radius: 8px;
  padding: 6px;
}

.sh-task-group-label {
  margin: 0 0 4px;
  font-size: 0.72rem;
  font-weight: 700;
  color: rgba(31, 111, 95, 0.88);
  text-transform: uppercase;
}

.sh-task-btns {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.sh-task-btn {
  padding: 4px 8px;
  background: #fff;
  border: 1px solid rgba(31, 111, 95, 0.3);
  border-radius: 6px;
  cursor: pointer;
  font-size: 0.72rem;
  color: #1f6f5f;
  transition: all 0.15s;
}

.sh-task-btn:hover {
  background: #1f6f5f;
  color: #fff;
}
</style>
