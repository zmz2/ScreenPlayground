<template>
  <v-sheet class="pa-4 rounded-xl reference-panel d-flex flex-column" color="surface">
    <div class="mb-3 d-flex align-center justify-space-between flex-wrap gap-2">
      <div class="text-subtitle-1 font-weight-medium">Reference Materials</div>
      <div class="d-flex gap-2 flex-wrap">
        <v-btn
          color="secondary"
          size="small"
          variant="tonal"
          data-testid="editor-load-references"
          @click="onLoadAll"
        >
          Load All References
        </v-btn>
        <v-btn
          color="primary"
          size="small"
          variant="tonal"
          data-testid="editor-read-requirements"
          :disabled="!current"
          @click="onReadRequirements"
        >
          Read Requirements
        </v-btn>
      </div>
    </div>

    <div v-if="referenceStore.references.length > 0" class="mb-3">
      <v-select
        v-model="selectedId"
        :items="referenceItems"
        item-title="title"
        item-value="id"
        data-testid="editor-reference-select"
        density="compact"
        hide-details
        label="Choose a reference"
        variant="outlined"
        @update:model-value="onSelectReference"
      />
    </div>

    <v-skeleton-loader
      v-if="loading"
      class="rounded-lg"
      type="article"
    />

    <div v-else-if="current" class="d-flex flex-column gap-3">
      <div>
        <div class="d-flex align-center gap-2 mb-1">
          <v-icon icon="mdi-book-open-page-variant" size="18" />
          <div class="text-h6">{{ current.title }}</div>
        </div>
        <div class="text-body-2 text-medium-emphasis">{{ current.summary }}</div>
      </div>

      <v-textarea
        class="plain-textarea reference-textarea flex-1-1-auto"
        color="primary"
        hide-details
        :model-value="current.markdown"
        readonly
        rows="16"
        variant="outlined"
      />
    </div>

    <v-alert
      v-else
      border="start"
      class="mt-2"
      type="warning"
    >
      No reference materials available
    </v-alert>
  </v-sheet>
</template>

<script setup>
  import { computed, ref } from 'vue'
  import { storeToRefs } from 'pinia'
  import { useReferenceStore } from '@/apps/editor/stores/reference'
  import { eventBus } from '@/shared/controller'

  const referenceStore = useReferenceStore()
  const { current, loading } = storeToRefs(referenceStore)
  const selectedId = ref(current.value?.id || '')

  const referenceItems = computed(() => referenceStore.references)

  async function onLoadAll () {
    await referenceStore.fetchAll()
    eventBus.emit('apps:editor:fetch_references', { source: 'reference-panel-button', count: referenceStore.references.length })
  }

  async function onSelectReference (id) {
    if (!id) return
    await referenceStore.setCurrent(id)
    eventBus.emit('apps:editor:select_reference', { source: 'reference-panel-select', id })
  }

  function onReadRequirements () {
    if (!current.value) return
    eventBus.emit('apps:editor:read_requirements', { source: 'reference-panel-button', id: current.value.id })
  }
</script>

<style scoped>
.reference-panel {
  min-height: 360px;
  height: 100%;
}
.plain-textarea :deep(textarea) {
  font-family: "SF Pro", "PingFang SC", "Helvetica Neue", Arial, sans-serif;
  line-height: 1.6;
}
.reference-textarea :deep(textarea) {
  height: 100%;
  min-height: 0;
  overflow: auto;
}
.gap-2 {
  gap: 8px;
}
</style>
