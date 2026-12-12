<template>
  <section class="detail-shell" data-testid="city-detail-shell" :style="pageVars">
    <header class="detail-header">
      <button data-testid="city-detail-back" type="button" @click="goHome">Back to fragment list</button>
      <button data-testid="city-detail-go-route" type="button" @click="goRoute">Go to route page</button>
      <button type="button" @click="goMemories">Go to memories</button>
    </header>

    <article v-if="record" class="detail-card">
      <div class="photo-placeholder" data-testid="city-detail-photo" :style="{ background: photoGradient(record.photoTone) }">
        <div class="photo-overlay">
          <span class="photo-emoji">{{ typeEmoji(record.typeId) }}</span>
          <div class="photo-caption">
            <strong>{{ record.name }}</strong>
            <span>{{ record.zoneName }} · {{ record.mood }}</span>
          </div>
        </div>
      </div>

      <div class="title-row">
        <div>
          <p class="eyebrow">Single Record</p>
          <h1 data-testid="city-detail-name">{{ record.name }}</h1>
          <p class="subtitle">{{ typeLabel(record.typeId) }} · {{ record.zoneName }} · {{ record.date }} {{ record.weekday }}</p>
        </div>
        <span class="stamp" data-testid="city-detail-rating">{{ stars(record.rating) }}</span>
      </div>

      <section class="detail-grid">
        <article class="meta-card">
          <div class="meta-line">
            <label>Mood</label>
            <strong data-testid="city-detail-mood">{{ record.mood }}</strong>
          </div>
          <div class="meta-line">
            <label>Route</label>
            <strong data-testid="city-detail-route">{{ routeLabel(record.routeId) }}</strong>
          </div>
          <div class="meta-line">
            <label>Worth revisiting</label>
            <strong data-testid="city-detail-want-again">{{ record.wantAgain ? 'Want to go again' : 'This time is enough' }}</strong>
          </div>
          <div class="meta-line column">
            <label>Tag</label>
            <div class="tag-list" data-testid="city-detail-tags">
              <span v-for="tag in record.tags" :key="`${record.id}-${tag}`">{{ tag }}</span>
              <span v-if="record.tags.length === 0">No tags yet</span>
            </div>
          </div>
        </article>

        <article class="comment-card">
          <p class="eyebrow">Comment</p>
          <p class="comment" data-testid="city-detail-comment">{{ record.comment }}</p>
          <div class="memory-line">
            <span>Film tone: {{ record.photoTone }}</span>
            <span>Created at {{ formatTime(record.createdAt) }}</span>
          </div>
        </article>
      </section>

      <section class="related-grid">
        <article class="related-card">
          <p class="eyebrow">Route</p>
          <h2>{{ relatedRoute?.title || 'Not added to route yet' }}</h2>
          <p>{{ relatedRoute?.note || 'You can edit this record and add it to a route.' }}</p>
          <div class="route-stops">
            <span v-for="stop in relatedRouteStops" :key="stop.id">{{ stop.name }}</span>
            <span v-if="relatedRouteStops.length === 0">Waiting to join route</span>
          </div>
        </article>

        <article class="related-card">
          <p class="eyebrow">Sync Status</p>
          <h2>This record has synced to</h2>
          <ul>
            <li>Total check-ins and average rating in fragment list</li>
            <li>Stop count and route description in route page</li>
            <li>Timeline and insight cards in memories</li>
          </ul>
        </article>
      </section>

      <footer class="action-row">
        <button data-testid="city-detail-edit" type="button" @click="showEditModal = true">Edit</button>
        <button data-testid="city-detail-delete" :disabled="deleting" type="button" @click="removeRecord">
          {{ deleting ? 'Deleting...' : 'Delete' }}
        </button>
        <p class="status" data-testid="city-detail-status">{{ statusText }}</p>
      </footer>
    </article>

    <article v-else class="detail-card missing-card" data-testid="city-detail-missing">
      <h2>Record not found</h2>
      <p>This record may have been deleted, or the current city list has been refreshed.</p>
      <button type="button" @click="goHome">Back to fragment list</button>
    </article>

    <RecordFormModal
      v-model="showEditModal"
      :initial-record="record"
      mode="edit"
      :mood-options="store.moodOptions"
      :route-options="store.routes"
      :tag-library="store.tagLibrary"
      :type-options="store.placeTypes"
      :zone-options="store.zones"
      @save="saveEdit"
    />
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { onBeforeRouteLeave, useRoute, useRouter } from 'vue-router'
  import RecordFormModal from '@/apps/soul-leather/components/RecordFormModal.vue'
  import { useSoulLeatherStore } from '@/apps/soul-leather/stores/soulLeather'

  const route = useRoute()
  const router = useRouter()
  const store = useSoulLeatherStore()
  const showEditModal = ref(false)
  const statusText = ref('Edits will sync to fragment list, route page and memories.')
  const deleting = ref(false)

  const recordId = computed(() => String(route.params.id || '').trim())
  const record = computed(() => store.records.find(item => item.id === recordId.value) || null)
  const relatedRoute = computed(() => store.routes.find(item => item.id === record.value?.routeId) || null)
  const relatedRouteStops = computed(() => store.records.filter(item => item.routeId === relatedRoute.value?.id).slice(0, 4))
  const pageVars = computed(() => ({
    '--city-accent': store.sessionMeta.accent || '#c46f43',
    '--city-ink': store.sessionMeta.ink || '#4a352b',
  }))

  onMounted(async () => {
    await store.startSession()
    if (record.value) {
      store.markDetailOpened(recordId.value)
    }
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/soul-leather')) {
      store.endSession()
    }
  })

  function typeLabel (typeId = '') {
    const type = store.typeMap[typeId]
    return type ? `${type.emoji} ${type.name}` : '📍 Fragment Place'
  }

  function routeLabel (routeId = '') {
    return store.routeMap[routeId]?.title || 'Not added to route'
  }

  function stars (rating = 0) {
    const safe = Math.max(1, Math.min(5, Number(rating || 0)))
    return '★'.repeat(safe) + '☆'.repeat(5 - safe)
  }

  function typeEmoji (typeId = '') {
    return store.typeMap[typeId]?.emoji || '📍'
  }

  function photoGradient (tone = '') {
    const map = {
      'Film Orange': 'linear-gradient(135deg, #e8a87c, #d4794a)',
      'Leather Brown': 'linear-gradient(135deg, #a07c5a, #6b4e3e)',
      'City Gray': 'linear-gradient(135deg, #8a8a8a, #5a5a5a)',
      'Night Blue': 'linear-gradient(135deg, #4a6fa5, #2d4a7a)',
      'Film Green': 'linear-gradient(135deg, #5a8a6a, #3a6a4a)',
      'Morning Mist Purple': 'linear-gradient(135deg, #9a7ab0, #6a5a80)',
    }
    return map[tone] || 'linear-gradient(135deg, #c46f43, #a05a30)'
  }

  function formatTime (value = '') {
    if (!value) return 'Unknown time'
    return new Date(value).toLocaleString('en-US', { hour12: false })
  }

  function goHome () {
    router.push('/apps/soul-leather')
  }

  function goRoute () {
    router.push('/apps/soul-leather/route')
  }

  function goMemories () {
    router.push('/apps/soul-leather/memories')
  }

  async function saveEdit (payload) {
    const updated = await store.updateRecord(recordId.value, payload)
    if (!updated) {
      statusText.value = 'Failed to save. Please try again.'
      return
    }
    showEditModal.value = false
    statusText.value = `"${updated.name}" updated. Sync info refreshed.`
  }

  async function removeRecord () {
    if (!record.value) return
    const ok = window.confirm(`Confirm delete "${record.value.name}"? This will sync affect routes and memory cards.`)
    if (!ok) return
    deleting.value = true
    const deleted = await store.deleteRecord(recordId.value)
    deleting.value = false
    if (!deleted) {
      statusText.value = 'Failed to delete. Please try again.'
      return
    }
    router.push('/apps/soul-leather')
  }
</script>

<style scoped>
.detail-shell {
  min-height: 100%;
  padding: 22px;
  color: var(--city-ink);
  background:
    radial-gradient(circle at 88% 10%, color-mix(in srgb, var(--city-accent) 18%, transparent), transparent 28%),
    linear-gradient(180deg, #f6efe5 0%, #efe3d6 100%);
}

.detail-header,
.title-row,
.action-row,
.detail-grid,
.related-grid,
.route-stops,
.tag-list,
.memory-line {
  display: flex;
}

.detail-header {
  gap: 10px;
  flex-wrap: wrap;
}

.detail-header button,
.action-row button,
.missing-card button {
  border: none;
  cursor: pointer;
  border-radius: 999px;
  padding: 10px 16px;
  font-weight: 600;
}

.detail-header button,
.action-row button {
  color: #fff8f1;
  background: linear-gradient(135deg, var(--city-accent), color-mix(in srgb, var(--city-accent) 60%, #7a5440 40%));
}

button:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.detail-card {
  margin-top: 16px;
  border-radius: 32px;
  padding: 24px;
  background: rgba(255, 250, 244, 0.92);
  box-shadow: 0 24px 42px rgba(38, 27, 20, 0.12);
}

.eyebrow,
.subtitle,
.comment,
.memory-line,
.status,
.related-card p,
.related-card ul {
  margin: 0;
}

.title-row {
  justify-content: space-between;
  gap: 18px;
  align-items: start;
}

.title-row h1,
.related-card h2 {
  margin: 0;
}

.subtitle,
.memory-line,
.status,
.related-card li {
  color: #7f6555;
}

.stamp {
  border-radius: 999px;
  padding: 12px 16px;
  color: #fff8f1;
  background: linear-gradient(135deg, var(--city-accent), #9a5f43);
}

.detail-grid,
.related-grid {
  gap: 16px;
  margin-top: 18px;
}

.detail-grid {
  align-items: stretch;
}

.detail-grid > article,
.related-card {
  flex: 1;
  border-radius: 24px;
  padding: 18px;
  background: rgba(84, 58, 44, 0.06);
}

.meta-line {
  display: grid;
  grid-template-columns: 110px 1fr;
  gap: 12px;
  padding: 10px 0;
  border-bottom: 1px dashed rgba(91, 67, 54, 0.14);
}

.meta-line:last-child {
  border-bottom: 0;
}

.meta-line.column {
  grid-template-columns: 1fr;
}

.tag-list,
.route-stops,
.memory-line {
  gap: 8px;
  flex-wrap: wrap;
}

.tag-list span,
.route-stops span {
  border-radius: 999px;
  padding: 8px 12px;
  background: rgba(91, 67, 54, 0.08);
}

.comment {
  line-height: 1.9;
  font-size: 1.02rem;
}

.memory-line {
  margin-top: 12px;
}

.related-card ul {
  padding-left: 20px;
  line-height: 1.8;
}

.action-row {
  margin-top: 18px;
  gap: 10px;
  flex-wrap: wrap;
  align-items: center;
}

.missing-card {
  text-align: center;
}

.photo-placeholder {
  height: 200px;
  border-radius: 22px;
  margin-bottom: 20px;
  position: relative;
  overflow: hidden;
  box-shadow: 0 8px 24px rgba(40, 28, 20, 0.15);
}

.photo-overlay {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 20px;
  background: linear-gradient(180deg, transparent 40%, rgba(0, 0, 0, 0.35));
}

.photo-emoji {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  font-size: 64px;
  filter: drop-shadow(0 4px 12px rgba(0,0,0,0.2));
}

.photo-caption {
  display: grid;
  gap: 2px;
  color: #fff;
}

.photo-caption strong {
  font-size: 1.1rem;
  text-shadow: 0 1px 4px rgba(0,0,0,0.3);
}

.photo-caption span {
  font-size: 0.85rem;
  text-shadow: 0 1px 3px rgba(0,0,0,0.2);
}

@media (max-width: 860px) {
  .detail-grid,
  .related-grid,
  .title-row {
    flex-direction: column;
  }

  .meta-line {
    grid-template-columns: 1fr;
  }
}
</style>
