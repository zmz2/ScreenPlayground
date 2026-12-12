<template>
  <header class="bit-stage-nav" data-testid="bit-stage-nav">
    <div class="top-line">
      <div>
        <p class="eyebrow">Current Draft</p>
        <h1>{{ title }}</h1>
        <p class="subtitle">{{ subtitle }}</p>
      </div>
      <div class="project-chip">
        <span>Current Project</span>
        <strong data-testid="bit-current-file">{{ store.fileName }}.png</strong>
        <small>{{ store.canvas.width }} x {{ store.canvas.height }} · {{ store.frameCount }} frames</small>
      </div>
    </div>

    <nav class="tab-line">
      <RouterLink
        v-for="stage in BIT_CANVAS_STAGES"
        :key="stage.id"
        :aria-current="stage.id === current ? 'page' : null"
        class="tab-link"
        :class="{ active: stage.id === current }"
        :data-testid="`bit-nav-${stage.id}`"
        :to="stage.path"
      >
        <strong>{{ stage.label }}</strong>
        <span>{{ stage.hint }}</span>
      </RouterLink>
    </nav>

    <div class="meta-line">
      <span class="badge">Pixels {{ store.paintedPixelCount }}</span>
      <span class="badge">Layers {{ store.layerCount }}</span>
      <span class="badge">Drafts {{ store.snapshotCount }}</span>
      <span class="badge">Exports {{ store.exportCount }}</span>
      <div class="cta-slot">
        <slot name="actions" />
      </div>
    </div>
  </header>
</template>

<script setup>
  import { BIT_CANVAS_STAGES } from '@/apps/bit-canvas/components/navigation'
  import { useBitCanvasStore } from '@/apps/bit-canvas/stores/bitCanvas'

  defineProps({
    current: { type: String, default: 'projects' },
    title: { type: String, default: 'Current Draft' },
    subtitle: { type: String, default: '' },
  })

  const store = useBitCanvasStore()
</script>
