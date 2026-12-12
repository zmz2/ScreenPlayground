<template>
  <div class="doctor-card">
    <div class="card-accent" />
    <div class="doctor-info">
      <div class="doctor-header">
        <div class="doctor-avatar-wrap">
          <div class="doctor-avatar" :style="{ background: avatarColor }">
            <span>{{ doctor.name.slice(0, 1) }}</span>
            <div class="avatar-inner-ring" />
          </div>
        </div>
        <div class="doctor-identity">
          <div class="doctor-name">{{ doctor.name }}</div>
          <div class="doctor-meta">{{ doctor.title }} · {{ doctor.specialty }}</div>
          <div class="doctor-hospital">
            <svg fill="currentColor" height="12" viewBox="0 0 24 24" width="12">
              <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z" />
            </svg>
            {{ doctor.hospital }}
          </div>
        </div>
        <div class="availability-dot" title="Available" />
      </div>
      <div class="doctor-stats">
        <span class="stat-item rating">
          <svg fill="currentColor" height="14" viewBox="0 0 24 24" width="14">
            <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
          </svg>
          <strong>{{ doctor.rating }}</strong>
        </span>
        <span class="stat-divider">|</span>
        <span class="stat-item">Fee <strong>¥{{ doctor.fee }}</strong></span>
        <span class="stat-divider">|</span>
        <span class="stat-item">Distance <strong>{{ doctor.distanceKm }}km</strong></span>
      </div>
      <div class="trust-badges">
        <v-tooltip v-if="doctor.certified" location="top" text="Hospital qualification certified">
          <template #activator="{ props }">
            <span v-bind="props" class="badge">
              <svg fill="currentColor" height="12" viewBox="0 0 24 24" width="12">
                <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" />
              </svg>
              Certified
            </span>
          </template>
        </v-tooltip>
        <v-tooltip v-if="doctor.experience" location="top" :text="`${doctor.experience} years in medical practice`">
          <template #activator="{ props }">
            <span v-bind="props" class="badge">
              <svg fill="currentColor" height="12" viewBox="0 0 24 24" width="12">
                <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 15l-5-5 1.41-1.41L10 14.17l7.59-7.59L19 8l-9 9z" />
              </svg>
              {{ doctor.experience }}yrs experience
            </span>
          </template>
        </v-tooltip>
        <v-tooltip v-if="doctor.patientCount" location="top" :text="`Total ${doctor.patientCount} patients seen`">
          <template #activator="{ props }">
            <span v-bind="props" class="badge">
              <svg fill="currentColor" height="12" viewBox="0 0 24 24" width="12">
                <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
              </svg>
              {{ doctor.patientCount }} patients
            </span>
          </template>
        </v-tooltip>
      </div>
    </div>
    <div class="doctor-actions">
      <v-btn
        class="action-btn-primary"
        min-height="46"
        size="small"
        style="width: 100%;"
        variant="flat"
        @click="$emit('select', doctor.id)"
      >View Schedule</v-btn>
    </div>
  </div>
</template>

<script setup>
  import { computed } from 'vue'

  const props = defineProps({
    doctor: {
      type: Object,
      required: true,
    },
  })

  defineEmits(['select', 'compare'])

  const avatarColors = ['#2d6b72', '#1a5f7a', '#2e8bc0', '#1a7a5e', '#4a7c9b']
  const avatarColor = computed(() => {
    const idx = props.doctor.name.charCodeAt(0) % avatarColors.length
    return avatarColors[idx]
  })
</script>

<style scoped>
.doctor-card {
  display: flex;
  justify-content: space-between;
  align-items: stretch;
  gap: 16px;
  padding: 18px;
  border-radius: 18px;
  background: linear-gradient(160deg, #f7faf9 0%, #f0f5f7 100%);
  border: 1px solid rgba(45, 107, 114, 0.1);
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
  box-shadow: 0 2px 12px rgba(45, 107, 114, 0.06);
}

.doctor-card:hover {
  border-color: rgba(45, 107, 114, 0.2);
  box-shadow: 0 8px 24px rgba(45, 107, 114, 0.12), 0 3px 10px rgba(45, 107, 114, 0.06);
  transform: translateY(-4px);
}

.doctor-card:focus-within {
  outline: 2px solid #2d6b72;
  outline-offset: 2px;
}

.card-accent {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 5px;
  background: linear-gradient(180deg, #3d8b94, #2d6b72);
  border-radius: 18px 0 0 18px;
  box-shadow: 2px 0 8px rgba(45, 107, 114, 0.2);
}

.doctor-info {
  flex: 1;
  min-width: 0;
  padding-left: 6px;
}

.doctor-header {
  display: flex;
  align-items: center;
  gap: 14px;
  margin-bottom: 10px;
}

.doctor-avatar-wrap {
  position: relative;
}

.doctor-avatar {
  width: 52px;
  height: 52px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  box-shadow: 0 4px 12px rgba(45, 107, 114, 0.2);
  position: relative;
}

.doctor-avatar span {
  color: #ffffff;
  font-size: 1.2rem;
  font-weight: 700;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.15);
  position: relative;
  z-index: 1;
}

.avatar-inner-ring {
  position: absolute;
  inset: -2px;
  border-radius: 50%;
  border: 2px solid rgba(255, 255, 255, 0.35);
}

.doctor-identity {
  flex: 1;
  min-width: 0;
}

.doctor-name {
  font-weight: 700;
  font-size: 1.08rem;
  color: #1a3d42;
  line-height: 1.3;
}

.doctor-meta {
  font-size: 0.88rem;
  color: #4d6064;
  margin-top: 3px;
  font-weight: 500;
}

.doctor-hospital {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.82rem;
  color: #6a8084;
  margin-top: 3px;
}

.doctor-hospital svg {
  color: #3d8b94;
  flex-shrink: 0;
}

.availability-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #22c55e;
  box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.2);
  flex-shrink: 0;
  animation: pulse-dot 2s infinite;
}

@keyframes pulse-dot {
  0%, 100% { box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.2); }
  50% { box-shadow: 0 0 0 6px rgba(34, 197, 94, 0.1); }
}

.doctor-stats {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-top: 10px;
  font-size: 0.85rem;
  color: #3d5054;
  flex-wrap: wrap;
  padding: 10px 14px;
  background: rgba(45, 107, 114, 0.06);
  border-radius: 10px;
}

.doctor-stats strong {
  color: #1a3d42;
  font-weight: 700;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 5px;
}

.stat-item.rating svg {
  color: #f59e0b;
  filter: drop-shadow(0 0 2px rgba(245, 158, 11, 0.4));
}

.stat-item.rating strong {
  color: #f59e0b;
  font-weight: 700;
}

.stat-divider {
  color: rgba(45, 107, 114, 0.25);
}

.trust-badges {
  display: flex;
  gap: 8px;
  margin-top: 10px;
  flex-wrap: wrap;
}

.badge {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 10px;
  border-radius: 20px;
  font-size: 0.78rem;
  font-weight: 600;
  background: linear-gradient(135deg, rgba(45, 107, 114, 0.1), rgba(45, 107, 114, 0.05));
  color: #2d6b72;
  border: 1px solid rgba(45, 107, 114, 0.15);
  box-shadow: 0 1px 4px rgba(45, 107, 114, 0.06);
}

.badge svg {
  color: #2d6b72;
}

.doctor-actions {
  display: flex;
  flex-direction: column;
  gap: 10px;
  flex-shrink: 0;
  justify-content: center;
}

.action-btn-primary {
  background: linear-gradient(135deg, #3d8b94, #2d6b72) !important;
  color: #ffffff !important;
  font-weight: 700 !important;
  border-radius: 12px !important;
  min-height: 46px !important;
  box-shadow: 0 3px 10px rgba(45, 107, 114, 0.25) !important;
}

.action-btn-primary:hover {
  box-shadow: 0 5px 16px rgba(45, 107, 114, 0.35) !important;
  transform: translateY(-2px);
}

.action-btn-primary:focus-visible {
  outline: 2px solid #2d6b72;
  outline-offset: 2px;
}

.action-btn-secondary {
  color: #1a5f7a !important;
  border: 2px solid rgba(45, 107, 114, 0.4) !important;
  border-radius: 12px !important;
  min-height: 46px !important;
  font-weight: 600 !important;
  background: rgba(45, 107, 114, 0.04) !important;
}

.action-btn-secondary:hover {
  background: rgba(45, 107, 114, 0.1) !important;
  border-color: rgba(45, 107, 114, 0.6) !important;
}

.action-btn-secondary:focus-visible {
  outline: 2px solid #1a5f7a;
  outline-offset: 2px;
}
</style>
