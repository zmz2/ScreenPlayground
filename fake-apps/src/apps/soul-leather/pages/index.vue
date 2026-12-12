<template>
  <section class="list-shell" data-testid="city-shell" :style="pageVars">
    <!-- Toast Notification -->
    <div v-if="toastText" class="soul-toast" :class="`toast-${toastType}`">
      <span>{{ toastText }}</span>
    </div>

    <header class="entry-header">
      <div class="entry-copy">
        <p class="eyebrow">Today's Record</p>
        <h1>Plan where you want to go today</h1>
        <p class="session-line">
          <span data-testid="city-city-label">{{ store.sessionMeta.cityLabel }}</span>
          <small>{{ store.sessionMeta.batchLabel }}</small>
        </p>
      </div>
      <div class="entry-actions">
        <button data-testid="city-save-checkpoint" :disabled="loadingStates.saveCheckpoint" type="button" @click="saveCheckpoint">
          {{ loadingStates.saveCheckpoint ? 'Saving...' : 'Save current progress' }}
        </button>
        <button class="ghost-btn" type="button" @click="showAddModal = true">Open entry form</button>
      </div>
    </header>

    <section class="gateway-grid">
      <article class="gateway-card route-focus" data-testid="city-featured-route">
        <p class="eyebrow">Recommended Route</p>
        <h2>{{ featuredRouteTitle }}</h2>
        <p>{{ featuredRouteNote }}</p>
        <div class="route-meta">
          <span data-testid="city-featured-route-stops">{{ featuredRouteStops }} stops</span>
          <span>{{ featuredRouteRating }} pts</span>
          <span>{{ featuredRouteDate }}</span>
        </div>
        <button data-testid="city-open-route" type="button" @click="goRoute">View route plan</button>
      </article>

      <article class="gateway-card">
        <p class="eyebrow">Memories</p>
        <h3>Convert wishlist places to check-ins</h3>
        <p>{{ store.wishlistCount }} items left in wishlist. After conversion, you will return to the list.</p>
        <button data-testid="city-open-memories" type="button" @click="goMemories">Open memories</button>
      </article>

      <article class="gateway-card">
        <p class="eyebrow">Recent Fragments</p>
        <h3>What was just recorded</h3>
        <p>{{ store.actionHistory.length }} recent updates, ready to continue anytime.</p>
        <button data-testid="city-open-history" type="button" @click="goHistory">View recent updates</button>
      </article>
    </section>

    <section class="insight-quick-strip">
      <article class="insight-quick-card" role="button" tabindex="0" @click="goInsights">
        <div class="iqc-icon">📊</div>
        <div class="iqc-body">
          <h4>Explore Insights</h4>
          <p>View your roaming preferences, mood distribution and city observations</p>
        </div>
        <span class="iqc-arrow">→</span>
      </article>
      <article class="insight-quick-card" role="button" tabindex="0" @click="goTags">
        <div class="iqc-icon">🏷️</div>
        <div class="iqc-body">
          <h4>Tags & Lists</h4>
          <p>Browse footprints by place type, zone and tags</p>
        </div>
        <span class="iqc-arrow">→</span>
      </article>
      <article class="insight-quick-card" role="button" tabindex="0" @click="goExplore">
        <div class="iqc-icon">🧭</div>
        <div class="iqc-body">
          <h4>Explore Cities</h4>
          <p>Browse places by type, manage wishlist</p>
        </div>
        <span class="iqc-arrow">→</span>
      </article>
    </section>

    <section v-if="store.records.length > 0" class="insight-preview-card">
      <div class="section-head">
        <div>
          <p class="eyebrow">INSIGHT SNAPSHOT</p>
          <h2>Your City Data Snapshot</h2>
        </div>
        <button class="ghost-btn" type="button" @click="goInsights">View all insights</button>
      </div>
      <div class="snapshot-grid">
        <article class="snapshot-item">
          <span class="si-label">Favorite Zone</span>
          <strong class="si-value">{{ store.favoriteZone?.name || '—' }}</strong>
          <small>{{ store.favoriteZone ? `${store.favoriteZone.count} check-ins` : '' }}</small>
        </article>
        <article class="snapshot-item">
          <span class="si-label">Top Mood</span>
          <strong class="si-value">{{ topMoodName }}</strong>
          <small>{{ topMoodCount ? `appeared ${topMoodCount} times` : '' }}</small>
        </article>
        <article class="snapshot-item">
          <span class="si-label">Most Common Place Type</span>
          <strong class="si-value">{{ topTypeName }}</strong>
          <small>{{ topTypeCount ? `${topTypeCount} times` : '' }}</small>
        </article>
        <article class="snapshot-item">
          <span class="si-label">Revisit Intent</span>
          <strong class="si-value">{{ revisitRateStr }}</strong>
          <small>Percentage of places worth revisiting</small>
        </article>
      </div>
    </section>

    <section class="stat-strip">
      <article>
        <span>Check-ins</span>
        <strong data-testid="city-stat-total">{{ store.totalCount }}</strong>
      </article>
      <article>
        <span>Wishlist</span>
        <strong data-testid="city-stat-wishlist">{{ store.wishlistCount }}</strong>
      </article>
      <article>
        <span>Avg Rating</span>
        <strong data-testid="city-stat-average">{{ store.averageRating || '0.0' }}</strong>
      </article>
    </section>

    <section class="list-layout">
      <article class="record-panel">
        <div class="section-head">
          <div>
            <p class="eyebrow">City Fragment List</p>
            <h2>Filter by place, zone and mood</h2>
          </div>
          <p class="page-snippet">Page {{ currentPage }} / {{ totalPages }}</p>
        </div>

        <div v-if="activeFilters.length > 0" class="filter-indicator">
          <span class="filter-indicator-label">Current filters:</span>
          <span v-for="filter in activeFilters" :key="filter.key" class="filter-badge">
            {{ filter.label }}
          </span>
        </div>

        <div class="filter-bar" data-testid="city-filter-bar">
          <input
            :class="{ 'input-active': store.searchQuery }"
            data-testid="city-search-input"
            placeholder="Search places, comments, tags"
            type="text"
            :value="store.searchQuery"
            @input="store.setSearchQuery($event.target.value)"
          >
          <select :class="{ 'select-active': store.filterType !== 'all' }" data-testid="city-filter-type" :value="store.filterType" @change="store.setFilterType($event.target.value)">
            <option value="all">All types</option>
            <option v-for="type in store.placeTypes" :key="type.id" :value="type.id">{{ type.emoji }} {{ type.name }}</option>
          </select>
          <select :class="{ 'select-active': store.filterZoneId !== 'all' }" data-testid="city-filter-zone" :value="store.filterZoneId" @change="store.setFilterZoneId($event.target.value)">
            <option value="all">All zones</option>
            <option v-for="zone in store.zones" :key="zone.id" :value="zone.id">{{ zone.mark }} {{ zone.name }}</option>
          </select>
          <button class="ghost-btn" data-testid="city-clear-filters" type="button" @click="clearFilters">Clear filters</button>
        </div>

        <div class="record-grid" data-testid="city-record-list">
          <article
            v-for="record in pagedRecords"
            :key="record.id"
            class="record-card"
            :data-testid="`city-record-card-${record.id}`"
            role="button"
            tabindex="0"
            @click="openDetail(record.id)"
            @keydown.enter.prevent="openDetail(record.id)"
          >
            <div class="record-top">
              <div>
                <h3>{{ record.name }}</h3>
                <p>{{ typeLabel(record.typeId) }} · {{ record.zoneName }}</p>
              </div>
              <span class="rating">{{ stars(record.rating) }}</span>
            </div>
            <p class="comment">{{ record.comment }}</p>
            <div class="tag-row">
              <span>{{ record.mood }}</span>
              <span v-for="tag in record.tags.slice(0, 2)" :key="`${record.id}-${tag}`">{{ tag }}</span>
            </div>
            <footer>
              <span>{{ record.date }} {{ record.weekday }}</span>
              <span>{{ routeLabel(record.routeId) }}</span>
            </footer>
          </article>
          <article v-if="store.filteredRecords.length === 0" class="record-card empty-card" data-testid="city-empty-state">
            <h3>No records match the current filter</h3>
            <p>You can clear filters or add a new city fragment.</p>
          </article>
        </div>

        <div class="pagination">
          <button :disabled="currentPage <= 1" type="button" @click="prevPage">Previous</button>
          <span>{{ pageRangeLabel }}</span>
          <button :disabled="currentPage >= totalPages" type="button" @click="nextPage">Next</button>
        </div>
      </article>

      <aside class="side-panel">
        <article class="side-card">
          <p class="eyebrow">Travel Tips</p>
          <ul class="hint-list">
            <li>{{ quickHint }}</li>
            <li>Memories shows wishlist progress and check-in content.</li>
            <li>Record detail page supports rating, tag and route adjustment.</li>
          </ul>
        </article>

        <article class="side-card">
          <p class="eyebrow">Recent Actions</p>
          <div class="feed-list">
            <article v-for="item in store.activityFeed.slice(0, 4)" :key="item.id" class="feed-item">
              <strong>{{ item.time }}</strong>
              <p>{{ item.text }}</p>
            </article>
            <p v-if="store.activityFeed.length === 0" class="empty-tip">No new actions yet.</p>
          </div>
        </article>

        <article class="side-card">
          <p class="eyebrow">Tag Heat</p>
          <div class="cloud-wrap" data-testid="city-tag-cloud">
            <span v-for="(tag, index) in store.tagCloud" :key="tag.name" :data-testid="`city-tag-cloud-item-${index}`" :style="{ fontSize: `${tag.size}px` }">
              {{ tag.name }}
            </span>
          </div>
        </article>
      </aside>
    </section>

    <footer class="page-footer">
      <p data-testid="city-status-text">{{ statusText }}</p>
    </footer>

    <RecordFormModal
      v-model="showAddModal"
      mode="add"
      :mood-options="store.moodOptions"
      :route-options="store.routes"
      :tag-library="store.tagLibrary"
      :type-options="store.placeTypes"
      :zone-options="store.zones"
      @save="saveNewRecord"
    />
  </section>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import RecordFormModal from '@/apps/soul-leather/components/RecordFormModal.vue'
  import { useSoulLeatherStore } from '@/apps/soul-leather/stores/soulLeather'

  const router = useRouter()
  const store = useSoulLeatherStore()
  const showAddModal = ref(false)
  const statusText = ref('Status will sync to routes and memories.')
  const toastText = ref('')
  const toastType = ref('success')
  let toastTimer = null
  const currentPage = ref(1)
  const loadingStates = ref({
    saveCheckpoint: false,
    rebuildBatch: false,
  })

  function setLoading (key, val) {
    loadingStates.value[key] = val
  }

  function showToast (message, type = 'success', duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastType.value = type
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }
  const recordsPerPage = 5

  const pageVars = computed(() => ({
    '--city-accent': store.sessionMeta.accent || '#c46f43',
    '--city-ink': store.sessionMeta.ink || '#4a352b',
    '--city-paper': store.sessionMeta.paper || '#f8efdf',
  }))

  const featuredRoute = computed(() => store.routeCards.find(route => route.id === store.sessionMeta.featuredRouteId) || store.routeCards[0] || null)
  const featuredRouteTitle = computed(() => featuredRoute.value?.title || 'No route yet')
  const featuredRouteNote = computed(() => featuredRoute.value?.note || store.sessionMeta.routeHeadline)
  const featuredRouteStops = computed(() => featuredRoute.value?.stopCount || 0)
  const featuredRouteRating = computed(() => featuredRoute.value?.avgRating || '0.0')
  const featuredRouteDate = computed(() => featuredRoute.value?.dateLabel || 'Awaiting schedule')
  const quickHint = computed(() => {
    if (store.wishlistCount > 0) {
      return `Main route "${featuredRouteTitle.value}" has ${featuredRouteStops.value} stops, ${store.wishlistCount} items left in wishlist.`
    }
    return `Main route "${featuredRouteTitle.value}" completed ${featuredRouteStops.value} stops, ratings and tags synced.`
  })

  const moodCounter = computed(() => {
    const c = new Map()
    for (const r of store.records) c.set(r.mood, (c.get(r.mood) || 0) + 1)
    return c
  })

  const topMoodName = computed(() => {
    const entries = [...moodCounter.value.entries()].sort((a, b) => b[1] - a[1])
    return entries[0]?.[0] || '—'
  })

  const topMoodCount = computed(() => {
    const entries = [...moodCounter.value.entries()].sort((a, b) => b[1] - a[1])
    return entries[0]?.[1] || 0
  })

  const typeCounter = computed(() => {
    const c = new Map()
    for (const r of store.records) c.set(r.typeId, (c.get(r.typeId) || 0) + 1)
    return c
  })

  const topTypeName = computed(() => {
    const entries = [...typeCounter.value.entries()].sort((a, b) => b[1] - a[1])
    const tp = store.placeTypes.find(t => t.id === entries[0]?.[0])
    return tp ? `${tp.emoji} ${tp.name}` : '—'
  })

  const topTypeCount = computed(() => {
    const entries = [...typeCounter.value.entries()].sort((a, b) => b[1] - a[1])
    return entries[0]?.[1] || 0
  })

  const revisitRateStr = computed(() => {
    if (store.records.length === 0) return '—'
    return Math.round((store.records.filter(r => r.wantAgain).length / store.records.length) * 100) + '%'
  })

  const activeFilters = computed(() => {
    const filters = []
    if (store.filterType !== 'all') {
      const type = store.placeTypes.find(t => t.id === store.filterType)
      if (type) filters.push({ label: `Type: ${type.emoji} ${type.name}`, key: 'type' })
    }
    if (store.filterZoneId !== 'all') {
      const zone = store.zones.find(z => z.id === store.filterZoneId)
      if (zone) filters.push({ label: `Zone: ${zone.mark} ${zone.name}`, key: 'zone' })
    }
    if (store.searchQuery) {
      filters.push({ label: `Search: ${store.searchQuery}`, key: 'search' })
    }
    return filters
  })

  const pagedRecords = computed(() => {
    const start = (currentPage.value - 1) * recordsPerPage
    return store.filteredRecords.slice(start, start + recordsPerPage)
  })

  const totalPages = computed(() => Math.max(1, Math.ceil(store.filteredRecords.length / recordsPerPage)))
  const pageRangeLabel = computed(() => {
    if (store.filteredRecords.length === 0) return 'No records yet'
    return `${Math.min((currentPage.value - 1) * recordsPerPage + 1, store.filteredRecords.length)} - ${Math.min(currentPage.value * recordsPerPage, store.filteredRecords.length)} / ${store.filteredRecords.length}`
  })

  watch(() => store.filteredRecords.length, () => {
    currentPage.value = 1
  })

  watch(totalPages, next => {
    if (currentPage.value > next) {
      currentPage.value = next
    }
  })

  onMounted(async () => {
    await store.startSession()
    store.markHomeViewed(typeof window !== 'undefined' && window.innerWidth <= 768 ? 'mobile' : 'desktop')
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

  function stars (rating = 0) {
    const safe = Math.max(1, Math.min(5, Number(rating || 0)))
    return '★'.repeat(safe) + '☆'.repeat(5 - safe)
  }

  function routeLabel (routeId = '') {
    if (!routeId) return 'Not added to route'
    return store.routeMap[routeId]?.title || 'Not added to route'
  }

  function clearFilters () {
    store.clearFilters()
    statusText.value = 'Filters cleared, list restored to all records.'
  }

  async function saveNewRecord (payload) {
    const record = await store.addRecord(payload)
    showAddModal.value = false
    if (!record) {
      statusText.value = 'Failed to add. Please try again later.'
      return
    }
    statusText.value = `"${record.name}" added. Route and memories will sync automatically.`
  }

  function openDetail (recordId = '') {
    store.markDetailOpened(recordId)
    router.push(`/apps/soul-leather/record/${recordId}`)
  }

  async function rebuildBatch () {
    setLoading('rebuildBatch', true)
    await store.rebuildCityBatch()
    setLoading('rebuildBatch', false)
    statusText.value = `City list refreshed: ${store.sessionMeta.batchLabel || store.sessionMeta.cityLabel}`
  }

  function goRoute () {
    router.push('/apps/soul-leather/route')
  }

  function goMemories () {
    router.push('/apps/soul-leather/memories')
  }

  function goHistory () {
    router.push('/apps/soul-leather/history')
  }

  function goInsights () {
    router.push('/apps/soul-leather/insights')
  }

  function goTags () {
    router.push('/apps/soul-leather/tags')
  }

  function goExplore () {
    router.push('/apps/soul-leather/explore')
  }

  function saveCheckpoint () {
    setLoading('saveCheckpoint', true)
    store.saveCheckpoint()
    setTimeout(() => setLoading('saveCheckpoint', false), 400)
    showToast('Progress saved', 'success')
    statusText.value = 'Current progress saved. Continue viewing in footprints.'
  }

  function prevPage () {
    if (currentPage.value <= 1) return
    currentPage.value -= 1
  }

  function nextPage () {
    if (currentPage.value >= totalPages.value) return
    currentPage.value += 1
  }
</script>

<style scoped>
.list-shell {
  min-height: 100%;
  padding: 20px;
  color: var(--city-ink);
  background:
    radial-gradient(circle at 8% 12%, color-mix(in srgb, var(--city-accent) 18%, transparent), transparent 34%),
    radial-gradient(circle at 88% 24%, rgba(98, 74, 59, 0.1), transparent 28%),
    linear-gradient(180deg, var(--city-paper) 0%, #f2eadf 100%);
}

.entry-header,
.gateway-card,
.record-panel,
.side-card,
.stat-strip article {
  border-radius: 24px;
  background: rgba(255, 251, 245, 0.9);
  box-shadow: 0 16px 34px rgba(45, 33, 26, 0.12);
}

.entry-header,
.entry-actions,
.gateway-grid,
.route-meta,
.stat-strip,
.section-head,
.filter-bar,
.pagination,
.record-top,
.tag-row,
.record-card footer,
.list-layout {
  display: flex;
}

.entry-header {
  padding: 20px;
  justify-content: space-between;
  gap: 18px;
  align-items: start;
}

.entry-copy h1,
.section-head h2,
.record-card h3,
.gateway-card h3 {
  margin: 0;
}

.session-line {
  margin: 8px 0 0;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  color: color-mix(in srgb, var(--city-ink) 72%, #ffffff 28%);
}

.session-line small {
  padding: 4px 10px;
  border-radius: 999px;
  font-size: 0.8rem;
  background: color-mix(in srgb, var(--city-accent) 18%, #fff7ec 82%);
}

.entry-actions {
  gap: 10px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.entry-actions button,
.gateway-card button,
.pagination button {
  border: none;
  cursor: pointer;
  border-radius: 999px;
  padding: 10px 14px;
  font-weight: 600;
  color: #fff9f1;
  background: linear-gradient(135deg, var(--city-accent), color-mix(in srgb, var(--city-accent) 60%, #7e5646 40%));
}

.entry-actions .ghost-btn,
.filter-bar .ghost-btn {
  color: var(--city-ink);
  background: rgba(255, 255, 255, 0.75);
  border: 1px solid rgba(93, 67, 55, 0.2);
}

button:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.gateway-grid {
  margin-top: 16px;
  gap: 12px;
  align-items: stretch;
}

.insight-quick-strip {
  margin-top: 12px;
  display: flex;
  gap: 12px;
}

.insight-quick-card {
  flex: 1;
  border-radius: 20px;
  padding: 16px;
  background: rgba(255, 251, 245, 0.85);
  box-shadow: 0 10px 22px rgba(40, 28, 20, 0.06);
  display: flex;
  align-items: center;
  gap: 14px;
  cursor: pointer;
  transition: background 0.2s, transform 0.15s;
}
.insight-quick-card:hover {
  background: rgba(255, 246, 233, 0.95);
  transform: translateY(-2px);
}
.iqc-icon {
  font-size: 28px;
  flex-shrink: 0;
}
.iqc-body {
  flex: 1;
  min-width: 0;
}
.iqc-body h4 {
  margin: 0 0 4px;
  font-size: 0.95rem;
}
.iqc-body p {
  margin: 0;
  font-size: 0.82rem;
  color: #7f6555;
  line-height: 1.4;
}
.iqc-arrow {
  font-size: 1.2rem;
  color: var(--city-accent);
  flex-shrink: 0;
}

.insight-preview-card {
  margin-top: 12px;
  border-radius: 24px;
  padding: 18px;
  background: rgba(255, 251, 245, 0.9);
  box-shadow: 0 16px 34px rgba(45, 33, 26, 0.1);
  display: grid;
  gap: 14px;
}

.snapshot-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.snapshot-item {
  border-radius: 16px;
  padding: 14px;
  text-align: center;
  background: rgba(255, 255, 255, 0.7);
  display: grid;
  gap: 4px;
}

.si-label {
  font-size: 0.78rem;
  color: #7c5e4d;
}

.si-value {
  font-size: 1.1rem;
  color: var(--city-accent);
}

.snapshot-item small {
  font-size: 0.75rem;
  color: #9a7e6d;
}

.gateway-card {
  flex: 1;
  min-width: 0;
  padding: 18px;
  display: grid;
  gap: 10px;
}

.route-focus {
  flex: 1.3;
  background: linear-gradient(145deg, rgba(255, 246, 233, 0.95), rgba(247, 234, 219, 0.9));
}

.route-focus h2 {
  margin: 0;
  font-size: 1.24rem;
}

.route-meta {
  gap: 8px;
  flex-wrap: wrap;
}

.route-meta span {
  border-radius: 999px;
  padding: 5px 10px;
  background: rgba(77, 53, 38, 0.08);
}

.stat-strip {
  margin-top: 12px;
  gap: 12px;
}

.stat-strip article {
  flex: 1;
  min-width: 0;
  padding: 14px 16px;
  display: grid;
  gap: 6px;
}

.stat-strip span {
  font-size: 0.85rem;
  color: #7c5e4d;
}

.section-head {
  justify-content: space-between;
  align-items: baseline;
  gap: 12px;
}

.filter-indicator {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
  margin-bottom: 10px;
  padding: 10px 14px;
  border-radius: 16px;
  background: rgba(196, 111, 67, 0.12);
  border: 1px dashed rgba(196, 111, 67, 0.3);
}

.filter-indicator-label {
  font-size: 0.85rem;
  color: #7c5e4d;
  font-weight: 600;
}

.filter-badge {
  border-radius: 999px;
  padding: 5px 10px;
  font-size: 0.82rem;
  font-weight: 600;
  color: #fff8f1;
  background: linear-gradient(135deg, var(--city-accent), #9a5f43);
}

.list-layout {
  margin-top: 16px;
  gap: 14px;
  align-items: start;
}

.record-panel {
  flex: 1.6;
  padding: 18px;
  display: grid;
  gap: 14px;
}

.page-snippet {
  margin: 0;
  font-size: 0.9rem;
  color: #7d6455;
}

.filter-bar {
  flex-wrap: wrap;
  gap: 10px;
}

.filter-bar input,
.filter-bar select {
  min-width: 160px;
  border: 1px solid rgba(88, 63, 52, 0.12);
  border-radius: 16px;
  padding: 10px 12px;
  font: inherit;
  color: var(--city-ink);
  background: rgba(255, 255, 255, 0.86);
}

.filter-bar input.input-active,
.filter-bar select.select-active {
  border-color: var(--city-accent);
  background: rgba(255, 252, 246, 0.95);
  box-shadow: 0 0 0 2px rgba(196, 111, 67, 0.2);
}

.record-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 14px;
}

.record-card {
  padding: 16px;
  background: linear-gradient(145deg, #fffefa, #f6efe6);
  display: grid;
  gap: 12px;
  cursor: pointer;
  border-radius: 20px;
  box-shadow: inset 0 0 0 1px rgba(78, 58, 47, 0.08);
}

.record-card .comment {
  margin: 0;
  line-height: 1.6;
}

.rating {
  color: #b76544;
}

.pagination {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.pagination button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.side-panel {
  flex: 1;
  min-width: 0;
  display: grid;
  gap: 16px;
}

.side-card {
  padding: 16px;
}

.hint-list {
  margin: 0;
  padding-left: 18px;
  display: grid;
  gap: 8px;
  color: #6c4f42;
}

.feed-list {
  display: grid;
  gap: 10px;
}

.feed-item {
  padding: 10px;
  border-radius: 12px;
  background: rgba(80, 58, 45, 0.06);
}

.feed-item strong {
  font-size: 0.78rem;
  color: #765947;
}

.feed-item p,
.empty-tip {
  margin: 6px 0 0;
  color: #5e4437;
}

.cloud-wrap {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.cloud-wrap span {
  color: color-mix(in srgb, var(--city-ink) 88%, #9a6c52 12%);
}

.page-footer {
  margin-top: 14px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.8);
  border-radius: 20px;
  box-shadow: 0 12px 24px rgba(32, 25, 18, 0.1);
}

@media (max-width: 1100px) {
  .gateway-grid,
  .list-layout,
  .entry-header {
    flex-direction: column;
  }

  .entry-actions {
    justify-content: flex-start;
  }
}

@media (max-width: 720px) {
  .list-shell {
    padding: 16px;
  }

  .entry-actions {
    display: grid;
    width: 100%;
  }
}

/* ===== Toast Notification ===== */
.soul-toast {
  position: fixed;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 9999;
  padding: 12px 24px;
  border-radius: 999px;
  font-size: 14px;
  font-weight: 600;
  animation: soul-toast-in 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
  text-align: center;
  max-width: 90vw;
}

.toast-success {
  background: linear-gradient(145deg, #8a7a6a 0%, #6a5a4a 100%);
  color: #fff;
  border: 1px solid rgba(138, 122, 106, 0.4);
}

@keyframes soul-toast-in {
  from {
    opacity: 0;
    transform: translateX(-50%) translateY(-20px);
  }
  to {
    opacity: 1;
    transform: translateX(-50%) translateY(0);
  }
}
</style>
