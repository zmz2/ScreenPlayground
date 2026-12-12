<template>
  <v-container class="py-6 px-4" data-testid="editor-draft-shell" fluid>
    <section class="write-panel card-surface pa-5 mb-5 elevation-3">
      <div class="write-header">
        <div class="text-h4 font-weight-bold">Single Document Edit · Focus on Content</div>
        <p class="text-body-2 write-lede">
          The writing page discards other distractions, focusing solely on the main text of the current document. The right sidebar displays progress hints, pending feedback, and reference status for easy navigation at any time.
        </p>
      </div>
      <div class="write-actions d-flex flex-wrap gap-3">
        <v-btn color="primary" size="large" @click="router.push('/apps/editor')">Back to Document Home</v-btn>
        <v-btn color="secondary" size="large" variant="tonal" @click="router.push('/apps/editor/references')">
          Go to Reference Materials
        </v-btn>
        <v-btn color="primary" size="large" variant="outlined" @click="router.push('/apps/editor/review')">
          View Review & Comments
        </v-btn>
      </div>
    </section>

    <section class="stage-layout">
      <v-row dense>
        <v-col cols="12" lg="8">
          <v-card class="pa-4 editor-stage elevation-3">
            <div class="stage-header d-flex align-center justify-space-between mb-2">
              <div>
                <div class="text-caption text-medium-emphasis">Main Text View</div>
                <div class="text-h6 font-weight-bold">
                  {{ docStore.doc.title || 'Untitled Document · Start Writing' }}
                </div>
              </div>
              <v-chip :color="docStore.doc.dirty ? 'warning' : 'success'" size="small" text-color="white">
                {{ docStore.doc.dirty ? 'Pending Save' : 'Saved' }}
              </v-chip>
            </div>
            <div class="stage-subheader text-body-2 text-medium-emphasis mb-4">
              Focus on one document at a time. The sidebar displays progress, feedback, and citation status, reducing page switching.
            </div>
            <EditorShell />
          </v-card>
        </v-col>

        <v-col cols="12" lg="4">
          <div class="rail d-flex flex-column gap-4">
            <v-card class="pa-4" elevation="2">
              <div class="text-caption text-medium-emphasis mb-2">Writing Activity</div>
              <v-list dense>
                <v-list-item>
                  <div class="list-label">Current Status</div>
                  <div class="list-value">{{ nextStepLabel }}</div>
                </v-list-item>
                <v-list-item>
                  <div class="list-label">Current Word Count</div>
                  <div class="list-value">{{ docStore.doc.stats.words }} words</div>
                </v-list-item>
                <v-list-item>
                  <div class="list-label">Section Headings</div>
                  <div class="list-value">{{ docStore.outline.length }} sections</div>
                </v-list-item>
              </v-list>
            </v-card>

            <v-card class="pa-4" elevation="2">
              <div class="text-caption text-medium-emphasis mb-2">Pending Feedback</div>
              <v-list dense>
                <v-list-item v-for="entry in timelineEntries" :key="entry.label">
                  <div class="list-label">{{ entry.label }}</div>
                  <div class="list-value">{{ entry.value }}</div>
                </v-list-item>
              </v-list>
              <div class="text-body-2 mt-2 text-medium-emphasis">
                Save status syncs to the review page's comment processing area.
              </div>
            </v-card>

            <v-card class="pa-4" elevation="2">
              <div class="text-caption text-medium-emphasis mb-2">Reference Sync</div>
              <div class="text-body-2 mb-3">
                {{ refStore.current?.summary || 'No reference content yet. Return to home to pair documents, or go to the reference page to complete collection.' }}
              </div>
              <v-btn block color="primary" variant="outlined" @click="router.push('/apps/editor/references')">
                Go to Reference Page
              </v-btn>
            </v-card>
          </div>
        </v-col>
      </v-row>
    </section>
  </v-container>
</template>

<script setup>
  import { computed, onMounted } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import EditorShell from '@/apps/editor/components/EditorShell.vue'
  import { fetchPairedTask } from '@/apps/editor/services/mockApi'
  import { useDocumentStore } from '@/apps/editor/stores/document'
  import { useReferenceStore } from '@/apps/editor/stores/reference'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const docStore = useDocumentStore()
  const refStore = useReferenceStore()

  // Vue Router navigation guard for unsaved changes
  onBeforeRouteLeave(() => {
    if (docStore.doc.dirty) {
      const answer = window.confirm('You have unsaved content. Are you sure you want to leave?')
      if (!answer) return false
    }
    return true
  })

  const nextStepLabel = computed(() => {
    if (!docStore.doc.content) return 'Body text not yet drafted'
    if (docStore.doc.dirty) return 'Unsaved changes'
    return 'Content saved, you can continue to review or check references'
  })

  const timelineEntries = computed(() => {
    const updatedAt = docStore.doc.updatedAt
    return [
      {
        label: 'Last Saved',
        value: updatedAt ? new Date(updatedAt).toLocaleTimeString() : 'Not saved',
      },
      {
        label: 'Title Length',
        value: `${docStore.doc.title?.length || 0} characters`,
      },
      {
        label: 'Citation Status',
        value: refStore.current ? 'Materials ready' : 'Waiting for pairing',
      },
    ]
  })

  async function loadPair (force = false) {
    if (!force && refStore.current && docStore.doc.id) return
    const pair = await fetchPairedTask()
    if (pair?.reference) {
      refStore.current = pair.reference
    }
    if (pair?.doc) {
      docStore.setDoc(pair.doc)
    }
  }

  onMounted(async () => {
    await loadPair(false)
    eventBus.emit('apps:editor:load_document', { source: 'draft-page' })
  })
</script>

<style scoped>
.card-surface {
  border-radius: 20px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(244, 247, 255, 0.98));
}
.write-panel {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.write-actions .v-btn {
  border-radius: 999px;
}
.write-lede {
  color: rgba(71, 85, 105, 0.78);
  max-width: 640px;
}
.stage-layout {
  min-height: calc(100vh - 220px);
}
.editor-stage {
  display: flex;
  flex-direction: column;
  min-height: 560px;
}
.stage-header .text-caption {
  letter-spacing: 0.05em;
}
.rail {
  display: flex;
  flex-direction: column;
  gap: 16px;
}
.list-label {
  font-size: 0.78rem;
  color: rgba(71, 85, 105, 0.65);
}
.list-value {
  font-size: 0.9rem;
  font-weight: 600;
}
.text-medium-emphasis {
  color: rgba(71, 85, 105, 0.68);
}
.timeline-title {
  font-size: 0.78rem;
  color: rgba(71, 85, 105, 0.6);
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
.v-card {
  border-radius: 16px;
}
</style>
