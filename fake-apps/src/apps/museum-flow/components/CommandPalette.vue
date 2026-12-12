<template>
  <div v-if="store.showCommandPalette" class="command-overlay" @click.self="close">
    <div class="command-palette">
      <div class="command-input-wrap">
        <v-icon class="command-search-icon" icon="mdi-magnify" />
        <input
          ref="inputRef"
          v-model="query"
          class="command-input"
          placeholder="Search exhibits, batches, work orders... or enter command"
          data-testid="mf-command-input"
          @input="onInput"
          @keydown.enter="executeCommand"
          @keydown.esc="close"
        >
        <kbd class="command-kbd">ESC</kbd>
      </div>

      <div v-if="results.length > 0" class="command-results">
        <div
          v-for="(item, i) in results"
          :key="item.id || i"
          class="command-result-item"
          :class="{ active: activeIndex === i }"
          @click="selectResult(item)"
          @mouseenter="activeIndex = i"
        >
          <v-icon class="mr-2" :icon="item.icon" size="18" />
          <div class="command-result-text">
            <div class="command-result-title">{{ item.title }}</div>
            <div class="command-result-subtitle">{{ item.subtitle }}</div>
          </div>
        </div>
      </div>

      <div v-else-if="query.trim()" class="command-empty">
        <p>No matching results</p>
      </div>

      <div class="command-footer">
        <span class="command-footer-item">
          <kbd>↑↓</kbd> Navigate
        </span>
        <span class="command-footer-item">
          <kbd>Enter</kbd> Select
        </span>
        <span class="command-footer-item">
          <kbd>Esc</kbd> Close
        </span>
      </div>
    </div>
  </div>
</template>

<script setup>
  import { computed, nextTick, ref, watch } from 'vue'
  import { useRouter } from 'vue-router'
  import { useMuseumFlowProStore } from '@/apps/museum-flow/stores/museumFlowPro'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const store = useMuseumFlowProStore()
  const query = ref('')
  const activeIndex = ref(0)
  const inputRef = ref(null)

  watch(() => store.showCommandPalette, async show => {
    if (show) {
      query.value = ''
      activeIndex.value = 0
      await nextTick()
      inputRef.value?.focus()
      eventBus.emit('apps:museum-flow:toggle_command_palette', { opened: true })
    }
  })

  const results = computed(() => {
    const q = query.value.trim().toLowerCase()
    if (!q) return []

    const items = []

    if (store.exhibits) for (const e of store.exhibits) {
      if (e.name.toLowerCase().includes(q) || e.code.toLowerCase().includes(q)) {
        items.push({
          id: e.id,
          type: 'exhibit',
          icon: 'mdi-robot-industrial-outline',
          title: `${e.code} · ${e.name}`,
          subtitle: `${e.hall} · Health Score ${e.healthScore}`,
          action: () => {
            store.selectExhibit(e.id)
            router.push('/apps/museum-flow/exhibit-health')
          },
        })
      }
    }

    if (store.tours) for (const t of store.tours) {
      if (t.code.toLowerCase().includes(q) || t.routeName.toLowerCase().includes(q) || t.guide.toLowerCase().includes(q)) {
        items.push({
          id: t.id,
          type: 'tour',
          icon: 'mdi-map-marker-path',
          title: `${t.code} · ${t.routeName}`,
          subtitle: `${t.guide} · ${t.status}`,
          action: () => {
            store.selectTour(t.id)
            router.push('/apps/museum-flow/tour-batch')
          },
        })
      }
    }

    if (store.zones) for (const z of store.zones) {
      if (z.name.toLowerCase().includes(q)) {
        const pct = Math.round((z.current / z.capacity) * 100)
        items.push({
          id: z.id,
          type: 'zone',
          icon: 'mdi-account-group-outline',
          title: z.name,
          subtitle: `Current ${z.current}/${z.capacity} (${pct}%)`,
          action: () => {
            store.selectZone(z.id)
            router.push('/apps/museum-flow/capacity')
          },
        })
      }
    }

    if (store.unifiedTasks) for (const t of store.unifiedTasks) {
      if (t.title.toLowerCase().includes(q)) {
        items.push({
          id: t.id,
          type: 'task',
          icon: t.type === 'todo' ? 'mdi-check-box-outline' : (t.type === 'workOrder' ? 'mdi-wrench-outline' : 'mdi-clipboard-check-outline'),
          title: t.title,
          subtitle: `${t.type === 'todo' ? 'To Do' : (t.type === 'workOrder' ? 'Work Order' : 'Rectification')} · ${t.status}`,
          action: () => {
            if (t.path) router.push(t.path)
          },
        })
      }
    }

    const quickActions = [
      { icon: 'mdi-account-group-outline', title: 'Open Capacity Management', subtitle: 'View zone visitor flow', action: () => router.push('/apps/museum-flow/capacity'), id: 'qa-capacity' },
      { icon: 'mdi-map-marker-path', title: 'Open Tour Batches', subtitle: 'View batch list', action: () => router.push('/apps/museum-flow/tour-batch'), id: 'qa-tour' },
      { icon: 'mdi-robot-industrial-outline', title: 'Open Exhibit Health', subtitle: 'View exhibit status', action: () => router.push('/apps/museum-flow/exhibit-health'), id: 'qa-exhibit' },
      { icon: 'mdi-calendar-sync-outline', title: 'Open Exhibition Switch', subtitle: 'View schedule', action: () => router.push('/apps/museum-flow/exhibition-switch'), id: 'qa-switch' },
      { icon: 'mdi-clipboard-pulse-outline', title: 'Open Drill Score', subtitle: 'View scores', action: () => router.push('/apps/museum-flow/drill-score'), id: 'qa-drill' },
    ]
    for (const qa of quickActions) {
      if (qa.title.toLowerCase().includes(q) || qa.subtitle.toLowerCase().includes(q)) {
        items.push(qa)
      }
    }

    return items
  })

  function onInput () {
    activeIndex.value = 0
  }

  function executeCommand () {
    // Notify the store that a command was executed (emits apps:museum-flow:handle_command)
    if (query.value.trim()) {
      store.handleCommand(query.value.trim())
    }
    if (results.value[activeIndex.value]) {
      selectResult(results.value[activeIndex.value])
    } else {
      close()
    }
  }

  function selectResult (item) {
    item.action?.()
    close()
  }

  function close () {
    store.toggleCommandPalette(false)
  }
</script>

<style scoped>
.command-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding-top: 15vh;
  z-index: 9999;
  backdrop-filter: blur(4px);
}

.command-palette {
  width: 100%;
  max-width: 560px;
  background: #fff;
  border-radius: 16px;
  box-shadow: 0 24px 80px rgba(0, 0, 0, 0.2);
  overflow: hidden;
}

.command-input-wrap {
  display: flex;
  align-items: center;
  padding: 16px;
  border-bottom: 1px solid rgba(17, 24, 39, 0.08);
  gap: 10px;
}

.command-search-icon {
  color: rgba(17, 24, 39, 0.4);
}

.command-input {
  flex: 1;
  border: none;
  outline: none;
  font-size: 15px;
  color: rgba(17, 24, 39, 0.9);
  background: transparent;
}

.command-input::placeholder {
  color: rgba(17, 24, 39, 0.35);
}

.command-kbd {
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(17, 24, 39, 0.06);
  font-size: 11px;
  color: rgba(17, 24, 39, 0.5);
  font-family: inherit;
}

.command-results {
  max-height: 320px;
  overflow-y: auto;
  padding: 8px;
}

.command-result-item {
  display: flex;
  align-items: center;
  padding: 10px 12px;
  border-radius: 10px;
  cursor: pointer;
  transition: background 100ms ease;
}

.command-result-item:hover,
.command-result-item.active {
  background: rgba(30, 136, 229, 0.08);
}

.command-result-text {
  flex: 1;
}

.command-result-title {
  font-size: 13px;
  font-weight: 600;
  color: rgba(17, 24, 39, 0.85);
}

.command-result-subtitle {
  font-size: 11px;
  color: rgba(17, 24, 39, 0.45);
  margin-top: 2px;
}

.command-empty {
  padding: 24px;
  text-align: center;
  color: rgba(17, 24, 39, 0.4);
}

.command-footer {
  display: flex;
  gap: 12px;
  padding: 10px 16px;
  border-top: 1px solid rgba(17, 24, 39, 0.06);
  font-size: 11px;
  color: rgba(17, 24, 39, 0.35);
}

.command-footer-item {
  display: flex;
  align-items: center;
  gap: 4px;
}

.command-footer-item kbd {
  padding: 1px 6px;
  border-radius: 4px;
  background: rgba(17, 24, 39, 0.06);
  font-size: 10px;
}
</style>
