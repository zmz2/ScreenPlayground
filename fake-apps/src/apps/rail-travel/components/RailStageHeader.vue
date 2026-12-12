<template>
  <header class="rail-stage-header">
    <!-- Brand Icon -->
    <div aria-hidden="true" class="rail-brand-mark">
      <svg viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
        <path d="M12 2c-4 0-8 .5-8 4v9.5C4 17.43 5.57 19 7.5 19L6 20.5v.5h12v-.5L16.5 19c1.93 0 3.5-1.57 3.5-3.5V6c0-3.5-4-4-8-4zM7.5 17c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm3.5-6H6V6h5v5zm2 0V6h5v5h-5zm3.5 6c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" />
      </svg>
    </div>

    <div class="hero-row">
      <div>
        <p class="eyebrow">{{ routeLabel }}</p>
        <h1>{{ title }}</h1>
        <p class="subtitle">{{ subtitle }}</p>
      </div>

      <div class="session-card">
        <span>Current Trip</span>
        <strong data-testid="rail-session-tag">{{ store.query.from || '—' }} → {{ store.query.to || '—' }}</strong>
        <p>{{ store.query.date || 'Please select departure date' }}</p>
      </div>
    </div>

    <nav aria-label="Travel Process Navigation" class="stage-nav">
      <RouterLink
        v-for="stage in RAIL_STAGES"
        :key="stage.id"
        :aria-current="stage.id === current ? 'page' : null"
        class="stage-link"
        :class="{ active: stage.id === current }"
        :data-testid="`rail-stage-nav-${stage.id}`"
        :to="stage.path"
      >
        <strong>{{ stage.label }}</strong>
        <span>{{ stage.hint }}</span>
      </RouterLink>
    </nav>
  </header>
</template>

<script setup>
  import { computed } from 'vue'
  import { RAIL_STAGES } from '@/apps/rail-travel/components/navigation'
  import { useRailTravelStore } from '@/apps/rail-travel/stores/railTravel'

  defineProps({
    current: { type: String, default: 'home' },
    title: { type: String, default: 'Rail Travel' },
    subtitle: { type: String, default: '' },
  })

  const store = useRailTravelStore()

  const routeLabel = computed(() => {
    const from = store.query?.from || 'TBD'
    const to = store.query?.to || 'TBD'
    return `${from} → ${to}`
  })
</script>
