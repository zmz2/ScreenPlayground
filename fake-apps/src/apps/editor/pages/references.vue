<template>
  <v-container class="py-6 px-2" data-testid="editor-references-shell" fluid>
    <div class="d-flex align-center justify-space-between flex-wrap gap-2 mb-4">
      <div>
        <div class="text-h5 font-weight-bold">Reference Center</div>
        <div class="text-body-2 text-medium-emphasis">
          Organize and match reference materials: collect, select, highlight, then send content back to the writing or review page.
        </div>
      </div>
      <div class="d-flex flex-wrap gap-2">
        <v-btn color="secondary" variant="text" @click="router.push('/apps/editor')">Back to Home</v-btn>
        <v-btn color="primary" variant="tonal" @click="router.push('/apps/editor/draft')">Go to Writing Page</v-btn>
        <v-btn color="secondary" variant="tonal" @click="router.push('/apps/editor/review')">Open Review Page</v-btn>
      </div>
    </div>

    <v-row dense>
      <v-col cols="12" md="8">
        <ReferencePanel />
      </v-col>
      <v-col cols="12" md="4">
        <div class="d-flex flex-column gap-3">
          <Outline :outline="refStore.outline" />
          <v-card class="pa-4" elevation="1">
            <div class="text-caption text-medium-emphasis">Current Document</div>
            <div class="text-subtitle-1 font-weight-bold mt-1">{{ docStore.doc.title || 'Untitled Document' }}</div>
            <div class="text-caption mt-2">{{ docStore.doc.stats.words }} words · {{ docStore.doc.stats.headings?.length || 0 }} headings</div>
          </v-card>
        </div>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
  import { onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import Outline from '@/apps/editor/components/Outline.vue'
  import ReferencePanel from '@/apps/editor/components/ReferencePanel.vue'
  import { fetchPairedTask } from '@/apps/editor/services/mockApi'
  import { useDocumentStore } from '@/apps/editor/stores/document'
  import { useReferenceStore } from '@/apps/editor/stores/reference'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const refStore = useReferenceStore()
  const docStore = useDocumentStore()

  onMounted(async () => {
    // Always load the full reference list so the picker UI is populated.
    await refStore.fetchAll()
    eventBus.emit('apps:editor:fetch_references', { source: 'references-page', count: refStore.references.length })
    if (!refStore.current || !docStore.doc.id) {
      const pair = await fetchPairedTask()
      if (pair?.reference) {
        refStore.current = pair.reference
      }
      if (pair?.doc) {
        docStore.setDoc(pair.doc)
      }
    }
    if (refStore.current) {
      eventBus.emit('apps:editor:select_reference', { source: 'references-page', id: refStore.current.id })
    }
  })
</script>

<style scoped>
.gap-3 {
  gap: 0.75rem;
}
.gap-2 {
  gap: 0.5rem;
}
</style>
