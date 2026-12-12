<template>
  <v-container class="py-6 px-4" data-testid="editor-home-shell" fluid>
    <section class="entry-panel card-surface elevation-2 pa-5 mb-6">
      <div class="entry-header">
        <div class="text-caption text-medium-emphasis">Current Document</div>
        <div class="text-h5 font-weight-bold entry-title">{{ manuscriptStatus.title }}</div>
        <p class="text-body-2 entry-lede">
          {{ lastSave }} · {{ manuscriptStatus.words }} words · {{ manuscriptStatus.headings }} sections
        </p>
      </div>
      <div class="entry-actions d-flex flex-wrap gap-3">
        <v-btn class="action-btn" color="primary" size="large" @click="router.push('/apps/editor/draft')">
          Continue Writing
        </v-btn>
        <v-btn
          class="action-btn"
          color="secondary"
          size="large"
          variant="tonal"
          @click="router.push('/apps/editor/references')"
        >
          References / Review
        </v-btn>
        <v-btn
          class="action-btn"
          color="primary"
          size="large"
          variant="outlined"
          @click="scrollToHistory"
        >
          Writing History
        </v-btn>
      </div>
    </section>

    <section class="grid-layout">
      <article class="manuscript-card card-surface elevation-1 pa-4">
        <div class="section-header">
          <div class="text-caption text-medium-emphasis">Continue Writing</div>
          <div class="text-body-2 text-medium-emphasis">{{ manuscriptStatus.dirty ? 'Unsaved changes' : 'Recently synced' }}</div>
        </div>
        <div class="text-h6 font-weight-medium mt-2">{{ manuscriptStatus.title }}</div>
        <div class="text-caption text-medium-emphasis mt-1">
          {{ manuscriptStatus.words }} words · {{ manuscriptStatus.headings }} sections · {{ manuscriptStatus.chars }} characters
        </div>
        <div class="next-phase mt-4 text-body-2">{{ nextPhaseLabel }}</div>
        <v-btn class="mt-4 goto-edit" color="primary" variant="tonal" @click="router.push('/apps/editor/draft')">
          Enter Single Document Edit
        </v-btn>
        <v-list class="mt-4" dense>
          <v-list-item>
            <div class="list-label">Document ID</div>
            <div class="list-value">{{ manuscriptStatus.id || 'Auto-generated' }}</div>
          </v-list-item>
          <v-list-item>
            <div class="list-label">Last Saved</div>
            <div class="list-value">{{ lastSave }}</div>
          </v-list-item>
        </v-list>
      </article>

      <article class="reference-card card-surface elevation-1 pa-4">
        <div class="section-header">
          <div class="text-caption text-medium-emphasis">Reference Materials</div>
          <div class="text-body-2 text-medium-emphasis">Prepare suitable paragraphs and citations</div>
        </div>
        <div class="text-h6 font-weight-medium mt-1">
          {{ refStore.current?.title || 'Waiting for material pairing' }}
        </div>
        <div class="text-body-2 text-medium-emphasis mt-2">
          {{ refStore.current?.summary || 'Return to reference page to complete collection, organization, and citation preparation.' }}
        </div>
        <v-list class="mt-4 reference-list" dense>
          <v-list-item v-for="item in referenceHighlights" :key="item.label">
            <div class="list-label">{{ item.label }}</div>
            <div class="list-value">{{ item.value }}</div>
          </v-list-item>
        </v-list>
        <v-btn class="mt-3" color="primary" variant="outlined" @click="router.push('/apps/editor/references')">
          Open Reference Page
        </v-btn>
      </article>

      <article ref="historySection" class="history-card card-surface elevation-1 pa-4">
        <div class="section-header">
          <div class="text-caption text-medium-emphasis">Writing History</div>
          <div class="text-body-2 text-medium-emphasis">Review save times and document status</div>
        </div>
        <p class="text-body-2 mt-2">
          After writing, adding citations, and reviewing, you can return here to confirm recent saves, draft status, and document ID.
        </p>
        <v-list dense>
          <v-list-item v-for="entry in historyEntries" :key="entry.label">
            <div class="list-label">{{ entry.label }}</div>
            <div class="list-value">{{ entry.detail }}</div>
          </v-list-item>
        </v-list>
      </article>
    </section>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { fetchPairedTask } from '@/apps/editor/services/mockApi'
  import { useDocumentStore } from '@/apps/editor/stores/document'
  import { useReferenceStore } from '@/apps/editor/stores/reference'

  const router = useRouter()
  const docStore = useDocumentStore()
  const refStore = useReferenceStore()
  const historySection = ref(null)

  const manuscriptStatus = computed(() => {
    const doc = docStore.doc
    const stats = doc.stats || { words: 0, chars: 0, headings: [] }
    return {
      id: doc.id || '',
      title: doc.title || 'Untitled Document',
      words: stats.words ?? 0,
      chars: stats.chars ?? 0,
      headings: stats.headings?.length ?? 0,
      dirty: doc.dirty,
    }
  })

  const referenceHighlights = computed(() => {
    const ref = refStore.current
    return [
      { label: 'Excerpt', value: ref?.highlights?.[0] || 'Pending collection' },
      { label: 'Citation Context', value: ref?.contexts?.join(' / ') || 'Auto-pairing' },
      { label: 'Key Sentence', value: ref?.highlight || 'Not yet highlighted' },
    ]
  })

  const historyEntries = computed(() => {
    if (!docStore.doc.updatedAt) {
      return [
        { label: 'Save Record', detail: 'Not yet saved. Save time will appear here after saving in the writing page.' },
        { label: 'Record Tip', detail: 'Records will continue to be added after saving for easy comparison of content before and after modifications.' },
      ]
    }
    return [
      { label: 'Last Saved', detail: new Date(docStore.doc.updatedAt).toLocaleString() },
      {
        label: 'Draft Status',
        detail: docStore.doc.dirty ? 'Content has been modified' : 'Content is synchronized',
      },
      { label: 'Document ID', detail: docStore.doc.id || 'Auto-generated' },
    ]
  })

  const lastSave = computed(() => {
    if (!docStore.doc.updatedAt) return 'Not saved'
    return new Date(docStore.doc.updatedAt).toLocaleString()
  })

  const nextPhaseLabel = computed(() => {
    if (!docStore.doc.content) return 'Body text not yet drafted'
    if (docStore.doc.dirty) return 'Unsaved changes'
    return 'Last save completed, you can view review feedback'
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

  function scrollToHistory () {
    historySection.value?.scrollIntoView({ behavior: 'smooth' })
  }

  onMounted(async () => {
    await loadPair(false)
  })
</script>

<style scoped>
.card-surface {
  border-radius: 20px;
  background: linear-gradient(180deg, rgba(255, 255, 255, 0.98), rgba(244, 247, 255, 0.98));
}
.entry-panel {
  display: flex;
  flex-direction: column;
  gap: 20px;
}
.entry-header {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.entry-lede {
  color: rgba(71, 85, 105, 0.78);
  max-width: 560px;
}
.path-line {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}
.path-chip {
  border-radius: 14px;
  padding: 10px 14px;
  background: rgba(59, 130, 246, 0.08);
  min-width: 170px;
}
.path-label {
  font-size: 0.75rem;
  text-transform: uppercase;
  letter-spacing: 0.06em;
  color: #0f172a;
}
.path-detail {
  font-size: 0.85rem;
  color: rgba(31, 41, 55, 0.7);
}
.entry-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.action-btn {
  min-width: 200px;
  border-radius: 999px;
}
.grid-layout {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 24px;
}
.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
.next-phase {
  color: rgba(71, 85, 105, 0.78);
}
.goto-edit {
  min-width: 200px;
  border-radius: 12px;
}
.reference-list,
.history-card .v-list {
  margin-top: 12px;
}
.list-label {
  font-size: 0.78rem;
  color: rgba(71, 85, 105, 0.65);
}
.list-value {
  font-size: 0.92rem;
  font-weight: 600;
}
.text-medium-emphasis {
  color: rgba(71, 85, 105, 0.65);
}
.history-card {
  min-height: 260px;
}
@media (min-width: 960px) {
  .entry-panel {
    flex-direction: column;
  }
}
</style>
