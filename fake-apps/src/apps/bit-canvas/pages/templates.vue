<template>
  <section class="bit-page" data-testid="bit-templates-page">
    <BitCanvasStageNav
      current="templates"
      subtitle="Different presets sync size, frame count, and export settings."
      title="Starting Templates"
    >
      <template #actions>
        <RouterLink class="bit-btn" to="/apps/bit-canvas/workspace">Go to Editor</RouterLink>
      </template>
    </BitCanvasStageNav>

    <main class="bit-page-layout">
      <section class="bit-grid">
        <article class="bit-panel templates-panel">
          <div class="bit-header-row">
            <div>
              <h2>Template Library</h2>
              <p>Applying a template updates project settings and creates a starting record.</p>
            </div>
          </div>

          <div class="template-grid">
            <article
              v-for="template in templates"
              :key="template.id"
              class="bit-card template-card"
              :data-testid="`bit-template-${template.id}`"
            >
              <strong>{{ template.name }}</strong>
              <span>{{ template.desc }}</span>
              <small>{{ template.size }}px · {{ template.frames }} frames · {{ template.presetLabel }}</small>
              <div class="bit-pill-row">
                <span class="bit-pill">Primary {{ template.primary }}</span>
                <span class="bit-pill">Accent {{ template.accent }}</span>
              </div>
              <button
                class="bit-btn primary"
                :data-testid="`bit-template-apply-${template.id}`"
                type="button"
                @click="applyTemplate(template)"
              >
                Apply and Continue Editing
              </button>
            </article>
          </div>
        </article>

        <aside class="bit-panel guide-panel">
          <h2>Current Project Status</h2>
          <p>{{ store.fileName }}.png</p>
          <div class="bit-pill-row">
            <span class="bit-pill">{{ store.canvas.width }} x {{ store.canvas.height }}</span>
            <span class="bit-pill">{{ store.frameCount }} frames</span>
            <span class="bit-pill">{{ store.layerCount }} layers</span>
            <span class="bit-pill">{{ store.exportPreset }}</span>
          </div>
          <div class="action-row">
            <RouterLink class="bit-btn" to="/apps/bit-canvas/workspace">Open Editor</RouterLink>
            <RouterLink class="bit-btn" to="/apps/bit-canvas/history">View Starting Records</RouterLink>
          </div>
          <p v-if="feedback" class="bit-note">{{ feedback }}</p>
        </aside>
      </section>
    </main>
  </section>
</template>

<script setup>
  import { onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import BitCanvasStageNav from '@/apps/bit-canvas/components/BitCanvasStageNav.vue'
  import { ensureBitCanvasReady, randomSuffix } from '@/apps/bit-canvas/components/stageRuntime'
  import { useBitCanvasStore } from '@/apps/bit-canvas/stores/bitCanvas'
  import { eventBus } from '@/shared/controller'
  import '@/apps/bit-canvas/components/bit-canvas-pages.css'

  const router = useRouter()
  const store = useBitCanvasStore()
  const feedback = ref('')

  const templates = [
    {
      id: 'idle-hero',
      name: 'Character Idle',
      desc: 'Suitable for character breathing and subtle weight shifts.',
      size: 32,
      frames: 4,
      preset: 'sprite-strip',
      presetLabel: 'Sprite Strip',
      primary: '#72FF4F',
      accent: '#0AC2FF',
    },
    {
      id: 'battle-cast',
      name: 'Skill Windup',
      desc: 'Suitable for combat actions with more noticeable frame differences.',
      size: 40,
      frames: 6,
      preset: 'battle-loop',
      presetLabel: 'Battle Loop',
      primary: '#FF7A59',
      accent: '#FF7DE9',
    },
    {
      id: 'npc-loop',
      name: 'NPC Loop',
      desc: 'Suitable for low-frequency action loops of scene characters.',
      size: 24,
      frames: 3,
      preset: 'npc-sheet',
      presetLabel: 'NPC Sheet',
      primary: '#FFF066',
      accent: '#6D5CFF',
    },
  ]

  function clearWorkspacePixels () {
    for (const frame of store.frames) {
      for (const layer of frame.layers) {
        layer.grid = layer.grid.map(() => '')
        layer.visible = true
        layer.locked = false
      }
    }
  }

  function normalizeFrameCount (targetFrames) {
    while (store.frameCount < targetFrames) {
      store.addFrame()
    }
    while (store.frameCount > targetFrames && store.frameCount > 1) {
      store.deleteFrame(store.frameCount - 1)
    }
    store.setActiveFrame(0)
  }

  function applyTemplate (template) {
    store.renameFile(`${template.id}_${randomSuffix()}`)
    store.setResolution(template.size)
    store.setExportPreset(template.preset)
    store.setTool('pencil')
    store.selectColor(template.primary)
    store.addCustomColor(template.accent)
    normalizeFrameCount(template.frames)
    clearWorkspacePixels()
    store.saveSnapshot(`Template Draft: ${template.name}`)
    // Emit create_canvas event for RL task tracking
    eventBus.emit('apps:bit-canvas:create_canvas', {
      templateId: template.id,
      templateName: template.name,
      size: template.size,
      frames: template.frames,
    })
    feedback.value = `Template "${template.name}" applied. Entering editor.`
    router.push('/apps/bit-canvas/workspace')
  }

  onMounted(async () => {
    await ensureBitCanvasReady(store)
  })
</script>

<style scoped>
.templates-panel {
  grid-column: span 8;
}

.guide-panel {
  grid-column: span 4;
}

.template-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.template-card {
  display: grid;
  gap: 8px;
}

.action-row {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

@media (max-width: 1080px) {
  .templates-panel,
  .guide-panel {
    grid-column: span 12;
  }

  .template-grid {
    grid-template-columns: 1fr;
  }
}
</style>
