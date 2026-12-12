<template>
  <section class="fleet-page">
    <header class="page-header">
      <h1>Fleet Maintenance</h1>
      <p>Full lifecycle management of vehicle repair and maintenance</p>
    </header>
    <div class="stats-row">
      <div class="stat-card"><span class="stat-num">{{ totalVehicles }}</span><span class="stat-label">Total Vehicles</span></div>
      <div class="stat-card stat-active"><span class="stat-num">{{ activeVehicles }}</span><span class="stat-label">In Operation</span></div>
      <div class="stat-card stat-maintenance"><span class="stat-num">{{ maintenanceCount }}</span><span class="stat-label">In Maintenance</span></div>
    </div>

    <div class="add-vehicle-btn-wrap">
      <button class="add-vehicle-btn" type="button" @click="showAddForm = !showAddForm">
        {{ showAddForm ? 'Collapse Form' : '+ Add Vehicle' }}
      </button>
    </div>

    <div v-if="showAddForm" class="vehicle-form">
      <h2>{{ editingVehicleId ? 'Edit Vehicle' : 'Add Vehicle' }}</h2>
      <div class="form-grid">
        <label class="form-field">
          <span>Plate Number</span>
          <input v-model="form.plate" placeholder="e.g.:BJ A12345" type="text">
        </label>
        <label class="form-field">
          <span>Vehicle Model</span>
          <input v-model="form.model" placeholder="e.g.:Jiefang J6P" type="text">
        </label>
        <label class="form-field">
          <span>Mileage (km)</span>
          <input v-model="form.mileage" placeholder="e.g.:128,500" type="text">
        </label>
        <label class="form-field">
          <span>Depot</span>
          <input v-model="form.depot" placeholder="e.g.:South City Depot" type="text">
        </label>
        <label class="form-field">
          <span>Next Maintenance Date</span>
          <input v-model="form.nextMaintenance" type="date">
        </label>
        <label class="form-field">
          <span>Status</span>
          <select v-model="form.status">
            <option value="active">In Operation</option>
            <option value="maintenance">In Maintenance</option>
            <option value="overdue">Maintenance Overdue</option>
          </select>
        </label>
      </div>
      <div class="form-actions">
        <button class="form-btn cancel" type="button" @click="cancelForm">Cancel</button>
        <button class="form-btn submit" type="button" @click="saveVehicle">Save</button>
      </div>
    </div>

    <div class="vehicle-list">
      <article v-for="v in vehicles" :key="v.id" class="vehicle-card">
        <div class="vehicle-icon">&#128666;</div>
        <div class="vehicle-info">
          <strong>{{ v.plate }}</strong>
          <p>{{ v.model }} · Mileage {{ v.mileage }}km</p>
        </div>
        <div class="vehicle-status">
          <span class="status-badge" :class="v.status">{{ v.statusLabel }}</span>
          <span class="next-maintenance">Next maintenance: {{ v.nextMaintenance }}</span>
        </div>
        <div class="vehicle-actions">
          <button class="action-btn edit" type="button" @click="editVehicle(v)">&#9998;</button>
          <button class="action-btn delete" type="button" @click="deleteVehicle(v.id)">&#128465;</button>
        </div>
      </article>
    </div>

    <div v-if="confirmDeleteId" class="confirm-overlay" @click.self="confirmDeleteId = null">
      <div class="confirm-dialog">
        <h3>Confirm Delete</h3>
        <p>Are you sure you want to delete this vehicle? This action cannot be undone.</p>
        <div class="confirm-actions">
          <button class="confirm-btn cancel" type="button" @click="confirmDeleteId = null">Cancel</button>
          <button class="confirm-btn danger" type="button" @click="confirmDelete">Confirm Delete</button>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup>
  import { computed, ref } from 'vue'

  const vehicles = ref([
    { id: 1, plate: 'BJ A12345', model: 'Jiefang J6P', mileage: '128,500', status: 'active', statusLabel: 'In Operation', nextMaintenance: '2026-05-15', depot: 'South City Depot' },
    { id: 2, plate: 'BJ B67890', model: 'Dongfeng Tianlong', mileage: '95,200', status: 'maintenance', statusLabel: 'In Maintenance', nextMaintenance: '2026-04-30', depot: 'North City Depot' },
    { id: 3, plate: 'BJ C11111', model: 'Shanqi Delong', mileage: '200,000', status: 'active', statusLabel: 'In Operation', nextMaintenance: '2026-06-01', depot: 'East City Depot' },
    { id: 4, plate: 'BJ D22222', model: 'Sinotruck HOWO', mileage: '156,800', status: 'overdue', statusLabel: 'Maintenance Overdue', nextMaintenance: '2026-04-20', depot: 'West City Depot' },
  ])

  const totalVehicles = computed(() => vehicles.value.length)
  const activeVehicles = computed(() => vehicles.value.filter(v => v.status === 'active').length)
  const maintenanceCount = computed(() => vehicles.value.filter(v => v.status === 'maintenance').length)

  const showAddForm = ref(false)
  const editingVehicleId = ref(null)
  const confirmDeleteId = ref(null)
  const form = ref({ plate: '', model: '', mileage: '', status: 'active', nextMaintenance: '', depot: '' })

  const statusLabelMap = { active: 'In Operation', maintenance: 'In Maintenance', overdue: 'Maintenance Overdue' }

  function resetForm () {
    form.value = { plate: '', model: '', mileage: '', status: 'active', nextMaintenance: '', depot: '' }
    editingVehicleId.value = null
  }

  function cancelForm () {
    showAddForm.value = false
    resetForm()
  }

  function editVehicle (v) {
    editingVehicleId.value = v.id
    form.value = {
      plate: v.plate,
      model: v.model,
      mileage: v.mileage,
      status: v.status,
      nextMaintenance: v.nextMaintenance,
      depot: v.depot || '',
    }
    showAddForm.value = true
  }

  function saveVehicle () {
    if (!form.value.plate || !form.value.model) {
      alert('Please fill in plate number and vehicle model')
      return
    }

    if (editingVehicleId.value) {
      const idx = vehicles.value.findIndex(v => v.id === editingVehicleId.value)
      if (idx !== -1) {
        vehicles.value[idx] = {
          ...vehicles.value[idx],
          plate: form.value.plate,
          model: form.value.model,
          mileage: form.value.mileage,
          status: form.value.status,
          statusLabel: statusLabelMap[form.value.status],
          nextMaintenance: form.value.nextMaintenance,
          depot: form.value.depot,
        }
      }
    } else {
      const newId = Math.max(0, ...vehicles.value.map(v => v.id)) + 1
      vehicles.value.push({
        id: newId,
        plate: form.value.plate,
        model: form.value.model,
        mileage: form.value.mileage,
        status: form.value.status,
        statusLabel: statusLabelMap[form.value.status],
        nextMaintenance: form.value.nextMaintenance,
        depot: form.value.depot,
      })
    }

    cancelForm()
  }

  function deleteVehicle (id) {
    confirmDeleteId.value = id
  }

  function confirmDelete () {
    if (confirmDeleteId.value) {
      vehicles.value = vehicles.value.filter(v => v.id !== confirmDeleteId.value)
      confirmDeleteId.value = null
    }
  }
</script>

<style scoped>
.fleet-page { --bg: #1a1a2e; --card: rgba(30,30,60,0.9); --accent: #e94560; --text: #eaeaea; --text2: #8892b0; min-height: calc(100vh - 24px); padding: 16px 16px 100px; color: var(--text); background: var(--bg); max-width: 100%; overflow-x: hidden; }
.page-header { margin-bottom: 18px; }
.page-header h1 { margin: 0 0 4px; font-size: 20px; font-weight: 700; }
.page-header p { margin: 0; font-size: 13px; color: var(--text2); }
.stats-row { display: grid; grid-template-columns: repeat(3,1fr); gap: 10px; margin-bottom: 14px; }
.stat-card { border-radius: 12px; padding: 14px; text-align: center; background: var(--card); border: 1px solid rgba(233,69,96,0.1); }
.stat-num { display: block; font-size: 24px; font-weight: 800; color: var(--accent); }
.stat-active .stat-num { color: #3dd49e; }
.stat-maintenance .stat-num { color: #f39c12; }
.stat-label { font-size: 11px; color: var(--text2); }
.vehicle-list { display: grid; gap: 10px; }
.vehicle-card { display: flex; gap: 12px; align-items: center; padding: 14px; border-radius: 12px; background: var(--card); border: 1px solid rgba(233,69,96,0.1); }
.vehicle-icon { font-size: 28px; }
.vehicle-info { flex: 1; }
.vehicle-info strong { display: block; font-size: 15px; }
.vehicle-info p { margin: 4px 0 0; font-size: 12px; color: var(--text2); }
.status-badge { padding: 3px 8px; border-radius: 6px; font-size: 11px; font-weight: 600; }
.status-badge.active { background: rgba(61,212,158,0.15); color: #3dd49e; }
.status-badge.maintenance { background: rgba(243,156,18,0.15); color: #f39c12; }
.status-badge.overdue { background: rgba(231,76,60,0.15); color: #e74c3c; }
.next-maintenance { display: block; margin-top: 4px; font-size: 11px; color: var(--text2); }

.add-vehicle-btn-wrap { margin: 14px 0; text-align: center; }

.add-vehicle-btn {
  border: 0;
  border-radius: 12px;
  padding: 12px 32px;
  background: linear-gradient(135deg, #e94560, #c0354c);
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  cursor: pointer;
  transition: all 0.2s ease;
  min-height: 48px;
}

.add-vehicle-btn:hover {
  transform: translateY(-2px);
  box-shadow: 0 6px 20px rgba(233, 69, 96, 0.4);
}

.vehicle-form {
  border-radius: 16px;
  padding: 20px;
  background: var(--card);
  border: 1px solid rgba(233, 69, 96, 0.2);
  margin-bottom: 14px;
}

.vehicle-form h2 {
  margin: 0 0 16px;
  font-size: 18px;
  color: var(--accent);
}

.form-grid {
  display: grid;
  gap: 12px;
  grid-template-columns: 1fr 1fr;
}

.form-field {
  display: grid;
  gap: 4px;
}

.form-field span {
  font-size: 12px;
  color: var(--text2);
  font-weight: 600;
}

.form-field input,
.form-field select {
  border: 1px solid rgba(233, 69, 96, 0.2);
  border-radius: 8px;
  padding: 10px 12px;
  background: rgba(10, 10, 25, 0.6);
  color: var(--text);
  font: inherit;
  font-size: 14px;
}

.form-field input:focus,
.form-field select:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 2px rgba(233, 69, 96, 0.2);
}

.form-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
  margin-top: 16px;
}

.form-btn {
  border: 0;
  border-radius: 10px;
  padding: 10px 24px;
  font: inherit;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
  min-height: 44px;
}

.form-btn.cancel {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text2);
}

.form-btn.submit {
  background: linear-gradient(135deg, #e94560, #c0354c);
  color: #fff;
}

.vehicle-actions {
  display: flex;
  gap: 8px;
}

.action-btn {
  border: 0;
  border-radius: 8px;
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font-size: 16px;
  transition: all 0.2s ease;
}

.action-btn.edit {
  background: rgba(61, 212, 158, 0.15);
  color: #3dd49e;
}

.action-btn.edit:hover {
  background: rgba(61, 212, 158, 0.3);
}

.action-btn.delete {
  background: rgba(231, 76, 60, 0.15);
  color: #e74c3c;
}

.action-btn.delete:hover {
  background: rgba(231, 76, 60, 0.3);
}

.confirm-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.6);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.confirm-dialog {
  background: var(--card);
  border-radius: 16px;
  padding: 24px;
  max-width: 400px;
  width: 90vw;
  border: 1px solid rgba(233, 69, 96, 0.3);
}

.confirm-dialog h3 {
  margin: 0 0 12px;
  color: var(--accent);
  font-size: 18px;
}

.confirm-dialog p {
  margin: 0 0 20px;
  color: var(--text2);
  font-size: 14px;
}

.confirm-actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.confirm-btn {
  border: 0;
  border-radius: 10px;
  padding: 10px 20px;
  font: inherit;
  font-weight: 700;
  font-size: 14px;
  cursor: pointer;
  min-height: 44px;
}

.confirm-btn.cancel {
  background: rgba(255, 255, 255, 0.1);
  color: var(--text2);
}

.confirm-btn.danger {
  background: linear-gradient(135deg, #e94560, #c0354c);
  color: #fff;
}

@media (max-width: 600px) {
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
