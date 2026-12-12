<template>
  <v-card
    class="score-card"
    :class="{ active }"
    rounded="xl"
    variant="tonal"
    @click="$emit('select')"
  >
    <div class="score-head">
      <div>
        <p class="plate">{{ vehicle.plate }}</p>
        <h3 class="name">{{ vehicle.name }}</h3>
        <p class="meta">{{ vehicle.depot }} · {{ vehicle.type }} · {{ vehicle.mileage.toLocaleString() }} km</p>
      </div>
      <div class="score-badge">
        <FleetToneChip :text="bandLabel" :tone="tone" />
        <div class="score-value" :class="`tone-${tone}`">
          <span class="score">{{ vehicle.score }}</span>
          <small>/100</small>
        </div>
      </div>
    </div>

    <v-progress-linear
      class="score-bar"
      :color="progressColor"
      height="10"
      :model-value="vehicle.score"
      rounded
    />

    <div class="score-foot">
      <div class="foot-item">
        <span>Status</span>
        <strong>{{ vehicle.status }}</strong>
      </div>
      <div class="foot-item">
        <span>Next Service</span>
        <strong>{{ vehicle.nextServiceAt }}</strong>
      </div>
      <div class="foot-item">
        <span>Tags</span>
        <strong>{{ (vehicle.tags || []).slice(0, 2).join(' / ') || 'None' }}</strong>
      </div>
    </div>
  </v-card>
</template>

<script setup>
  import { computed } from 'vue'
  import FleetToneChip from '@/apps/fleet-maint/components/FleetToneChip.vue'
  import { FLEET_SCORE_BANDS } from '@/apps/fleet-maint/constants'

  const props = defineProps({
    vehicle: { type: Object, required: true },
    active: { type: Boolean, default: false },
  })

  defineEmits(['select'])

  const tone = computed(() => {
    const score = Number(props.vehicle?.score || 0)
    const band = [...FLEET_SCORE_BANDS].find(item => score >= item.min) || FLEET_SCORE_BANDS.at(-1)
    return band?.tone || 'blue'
  })

  const bandLabel = computed(() => {
    const score = Number(props.vehicle?.score || 0)
    const band = [...FLEET_SCORE_BANDS].find(item => score >= item.min) || FLEET_SCORE_BANDS.at(-1)
    return band?.label || 'Unknown'
  })

  const progressColor = computed(() => {
    const map = { green: 'success', blue: 'info', yellow: 'warning', red: 'error' }
    return map[String(tone.value)] || 'info'
  })
</script>

<style scoped>
.score-card {
  cursor: pointer;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background: rgba(16, 19, 22, 0.58);
  transition: transform 120ms ease, border-color 120ms ease, background 120ms ease;
  /* Elder: larger hot zone */
  padding: 4px;
}

.score-card:hover {
  transform: translateY(-1px);
  border-color: rgba(70, 211, 255, 0.20);
}

.score-card.active {
  border-color: rgba(245, 200, 76, 0.32);
  background: rgba(18, 22, 26, 0.72);
  box-shadow: 0 0 0 2px rgba(245, 200, 76, 0.10), inset 3px 0 0 rgba(245, 200, 76, 0.6);
}

.score-head {
  padding: 14px 14px 12px;
  display: flex;
  justify-content: space-between;
  gap: 14px;
}

.plate {
  margin: 0;
  letter-spacing: 0.12em;
  font-size: 0.82rem; /* Elder: larger font */
  color: rgba(245, 246, 248, 0.68);
}

.name {
  margin: 4px 0 0;
  font-size: 1.14rem; /* Elder: larger font */
  letter-spacing: 0.01em;
}

.meta {
  margin: 6px 0 0;
  color: rgba(245, 246, 248, 0.62);
  font-size: 0.94rem; /* Elder: larger font */
}

.score-badge {
  display: grid;
  justify-items: end;
  gap: 10px;
  align-content: start;
}

.score-value {
  display: flex;
  align-items: baseline;
  gap: 6px;
}

.score {
  font-size: 1.9rem;
  letter-spacing: 0.02em;
  font-weight: 760;
}

.tone-green {
  color: #7ef0b1;
}
.tone-blue {
  color: #7ad8ff;
}
.tone-yellow {
  color: #ffd56a;
}
.tone-red {
  color: #ff7c7c;
}

.score-bar {
  margin: 0 14px 10px;
  opacity: 0.92;
}

.score-foot {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
  padding: 0 14px 14px;
}

.foot-item span {
  display: block;
  font-size: 0.80rem; /* Elder: larger */
  color: rgba(245, 246, 248, 0.62);
}

.foot-item strong {
  display: block;
  margin-top: 3px;
  font-size: 0.94rem; /* Elder: larger */
  color: rgba(245, 246, 248, 0.88);
}
</style>
