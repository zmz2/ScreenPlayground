<template>
  <v-container class="py-6 px-4" data-testid="editor-review-shell" fluid>
    <section class="review-panel card-surface elevation-2 pa-5 mb-5">
      <div>
        <div class="text-h4 font-weight-bold">Document Review · Comments & Todos</div>
        <p class="text-body-2 review-lede">
          The review page focuses on comments, feedback, and structural issues that need attention. Confirm all item statuses before closing, then return to the writing page to proceed.
        </p>
      </div>
      <div class="review-actions d-flex flex-wrap gap-3">
        <v-btn color="primary" size="large" @click="router.push('/apps/editor/draft')">
          Back to Writing
        </v-btn>
        <v-btn color="secondary" size="large" variant="tonal" @click="router.push('/apps/editor')">
          Back to Document Home
        </v-btn>
        <v-btn color="primary" size="large" variant="outlined" @click="router.push('/apps/editor/references')">
          View Reference Materials
        </v-btn>
      </div>
    </section>

    <v-row align="stretch" class="review-layout" dense>
      <v-col cols="12" md="8">
        <v-card class="pa-4 review-shell elevation-3">
          <div class="review-masthead d-flex align-center justify-space-between mb-3">
            <div>
              <div class="text-caption text-medium-emphasis">Rendered Preview</div>
              <div class="text-h6 font-weight-bold">
                {{ docStore.doc.title || 'Untitled Document' }}
              </div>
            </div>
            <div class="review-chip">
              <v-chip
                :color="docStore.doc.dirty ? 'warning' : 'success'"
                size="small"
                text-color="white"
              >
                {{ docStore.doc.dirty ? 'Save before writing' : 'Structure stable · Ready to submit' }}
              </v-chip>
            </div>
          </div>
          <div class="preview-shell">
            <PreviewPane :content="docStore.doc.content" />
          </div>
          <div class="review-toolbar mt-4 d-flex flex-wrap gap-3">
            <v-btn color="primary" size="small" variant="tonal" @click="scrollToOutline">Jump to Structure</v-btn>
            <v-btn color="secondary" size="small" variant="outlined" @click="router.push('/apps/editor/references')">
              Check References
            </v-btn>
            <v-chip size="small" variant="tonal">
              {{ highlightMessage }}
            </v-chip>
          </div>
        </v-card>
      </v-col>

      <v-col cols="12" md="4">
        <div class="right-stack d-flex flex-column gap-4">
          <v-card class="pa-4 elevation-2">
            <div class="text-caption text-medium-emphasis mb-2">Statistics & Status</div>
            <StatusBar :dirty="docStore.doc.dirty" :stats="docStore.doc.stats" :updated-at="docStore.doc.updatedAt" />
          </v-card>

          <v-card ref="outlineCard" class="pa-4 elevation-2">
            <div class="text-caption text-medium-emphasis mb-2">Document Outline</div>
            <Outline :outline="docStore.outline" />
          </v-card>

          <v-card class="pa-4 elevation-2">
            <div class="text-caption text-medium-emphasis mb-2">Comments & Todos</div>
            <v-list dense>
              <v-list-item v-for="item in reviewChecklist" :key="item.label">
                <div class="list-label">{{ item.label }}</div>
                <div class="list-value">{{ item.value }}</div>
              </v-list-item>
            </v-list>
            <div class="text-body-2 mt-2 text-medium-emphasis">
              All comments become todos. Confirm the current color represents "resolved" before closing.
            </div>
          </v-card>
        </div>
      </v-col>
    </v-row>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import Outline from '@/apps/editor/components/Outline.vue'
  import PreviewPane from '@/apps/editor/components/PreviewPane.vue'
  import StatusBar from '@/apps/editor/components/StatusBar.vue'
  import { fetchPairedTask } from '@/apps/editor/services/mockApi'
  import { useDocumentStore } from '@/apps/editor/stores/document'
  import { useReferenceStore } from '@/apps/editor/stores/reference'
  import { eventBus } from '@/shared/controller'

  const router = useRouter()
  const docStore = useDocumentStore()
  const refStore = useReferenceStore()
  const outlineCard = ref(null)

  const reviewChecklist = computed(() => {
    const outlineCount = docStore.outline.length
    return [
      {
        label: 'Structure Coherence',
        value: outlineCount ? `${outlineCount} heading levels` : 'Structure needs to be added',
      },
      {
        label: 'Save Confirmation',
        value: docStore.doc.dirty ? 'Please save first' : 'Safe to proceed',
      },
      {
        label: 'Reference Preparation',
        value: refStore.current ? 'Materials ready' : 'Reference page needs to be filled',
      },
    ]
  })

  const highlightMessage = computed(() => {
    if (!docStore.doc.content) return 'Body text is empty'
    return docStore.doc.dirty ? 'Save before continuing' : 'Content synchronized'
  })

  function scrollToOutline () {
    outlineCard.value?.scrollIntoView({ behavior: 'smooth' })
  }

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
    eventBus.emit('apps:editor:navigate_review', { source: 'review-page' })
    eventBus.emit('apps:editor:analyze_outline', { source: 'review-page', headings: docStore.outline.length })
  })
</script>

<style scoped>
.review-panel {
  border-radius: 22px;
  background: linear-gradient(180deg, #eef2ff, #ffffff);
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 20px;
}
.review-lede {
  color: rgba(71, 85, 105, 0.82);
  max-width: 480px;
}
.review-actions .v-btn {
  min-width: 180px;
  border-radius: 999px;
}
.review-layout {
  gap: 24px;
}
.review-shell {
  display: flex;
  flex-direction: column;
  min-height: 620px;
}
.review-masthead {
  border-bottom: 1px solid rgba(148, 163, 184, 0.3);
  padding-bottom: 16px;
}
.preview-shell {
  min-height: 420px;
  max-height: 70vh;
  overflow: hidden;
}
.review-toolbar {
  border-top: 1px solid rgba(148, 163, 184, 0.3);
  padding-top: 12px;
}
.right-stack .v-card {
  border-radius: 16px;
}
.list-label {
  font-size: 0.78rem;
  color: rgba(71, 85, 105, 0.7);
}
.list-value {
  font-size: 0.95rem;
  font-weight: 600;
}
.text-medium-emphasis {
  color: rgba(71, 85, 105, 0.7);
}
.review-chip .v-chip {
  text-transform: uppercase;
  letter-spacing: 0.08em;
}
</style>
