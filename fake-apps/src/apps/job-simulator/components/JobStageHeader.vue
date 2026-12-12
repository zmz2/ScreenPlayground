<template>
  <header class="job-stage-header" data-testid="job-stage-header">
    <div class="hero-row">
      <div>
        <p class="eyebrow">{{ heroEyebrow }}</p>
        <h1>{{ heroTitle }}</h1>
        <p class="subtitle">{{ heroSubtitle }}</p>
      </div>

      <div class="session-card">
        <span>Job Target</span>
        <strong>{{ store.intent.role || 'Set a target position first' }}</strong>
        <p>{{ store.lastActionText || 'Positions, applications, interviews and offers will be updated as you progress.' }}</p>
      </div>
    </div>

    <nav aria-label="Job Process Navigation" class="stage-nav">
      <RouterLink
        v-for="stage in JOB_STAGE_ORDER"
        :key="stage.id"
        :aria-current="stage.id === current ? 'page' : null"
        class="stage-link"
        :class="{ active: stage.id === current }"
        :data-testid="`job-stage-nav-${stage.id}`"
        :to="stage.path"
      >
        <div class="stage-title">
          <strong>{{ stage.label }}</strong>
          <span>{{ stageCount(stage.id) }}</span>
        </div>
        <small>{{ stage.hint }}</small>
      </RouterLink>
    </nav>

    <div class="meta-row">
      <div class="summary-badges">
        <span class="badge">
          Applied
          <strong data-testid="job-stage-total">{{ store.stats.total }}</strong>
        </span>
        <span class="badge">
          Interview
          <strong data-testid="job-stage-interview">{{ store.stats.interviewCount }}</strong>
        </span>
        <span class="badge">
          Offer
          <strong data-testid="job-stage-offer">{{ store.stats.offerCount }}</strong>
        </span>
        <span class="badge">
          Unread
          <strong>{{ store.unreadCount }}</strong>
        </span>
      </div>
    </div>
  </header>
</template>

<script setup>
  import { computed } from 'vue'
  import { JOB_STAGE_ORDER } from '@/apps/job-simulator/components/navigation'
  import { useJobSimulatorStore } from '@/apps/job-simulator/stores/jobSimulator'

  const props = defineProps({
    current: { type: String, default: 'discover' },
    title: { type: String, default: '' },
    subtitle: { type: String, default: '' },
  })

  const store = useJobSimulatorStore()

  const heroEyebrow = computed(() => {
    const stage = JOB_STAGE_ORDER.find(item => item.id === props.current)
    const city = store.intent.city || 'City TBD'
    return `${stage?.label || 'Job Process'} · ${city}`
  })

  const heroTitle = computed(() => {
    if (props.title) return props.title
    const stage = JOB_STAGE_ORDER.find(item => item.id === props.current)
    return stage?.label || 'Job Process'
  })

  const heroSubtitle = computed(() => {
    if (props.subtitle) return props.subtitle
    const unread = store.unreadCount || 0
    const nextAction = store.lastActionText || 'No records yet'
    return `${unread} messages to view · ${nextAction}`
  })

  function stageCount (stageId) {
    if (stageId === 'discover') return `${store.recommendedJobs.length} recommendations`
    if (stageId === 'resume') return `${store.resumes.length} resumes`
    if (stageId === 'delivery') return `${store.stats.total} applications`
    if (stageId === 'interview') return `${store.interviews.length} sessions scheduled`
    if (stageId === 'messages') return `${store.unreadCount} unread`
    if (stageId === 'offer') return `${store.offerApplications.length} Offers`
    if (stageId === 'history') return `${store.actionHistory.length} records`
    return ''
  }
</script>
