<template>
  <section class="explore-shell" :style="pageVars">
    <header class="explore-header">
      <div>
        <p class="eyebrow">DISCOVER</p>
        <h1>Explore Cities</h1>
        <p>Browse Places by type, check in or add to wishlist</p>
      </div>
      <div class="header-actions">
        <button type="button" @click="router.push('/apps/soul-leather')">Back to Records</button>
        <button type="button" @click="router.push('/apps/soul-leather/tags')">View Tag List</button>
      </div>
    </header>

    <section class="explore-stats">
      <article class="explore-stat">
        <span class="es-num">{{ store.totalCount }}</span>
        <span class="es-label">Checked In</span>
      </article>
      <article class="explore-stat">
        <span class="es-num">{{ store.wishlistCount }}</span>
        <span class="es-label">Wishlist</span>
      </article>
      <article class="explore-stat">
        <span class="es-num">{{ store.routes.length }}</span>
        <span class="es-label">Route</span>
      </article>
      <article class="explore-stat">
        <span class="es-num">{{ store.averageRating }}</span>
        <span class="es-label">Avg Rating</span>
      </article>
    </section>

    <div class="tab-bar">
      <button
        v-for="t in tabList"
        :key="t.value"
        class="tab-btn"
        :class="{ active: activeTab === t.value }"
        @click="activeTab = t.value"
      >{{ t.label }}</button>
    </div>

    <section class="explore-grid">
      <article v-for="record in filtered" :key="record.id" class="explore-card">
        <div class="card-photo" :style="{ background: photoGradient(record.photoTone) }">
          <span class="photo-badge">{{ typeEmoji(record.typeId) }}</span>
        </div>
        <div class="card-body">
          <div class="card-head">
            <div>
              <h3>{{ record.name }}</h3>
              <p class="card-sub">{{ record.zoneName }} · {{ record.date }}</p>
            </div>
            <span class="card-rating">{{ '★'.repeat(record.rating) + '☆'.repeat(5 - record.rating) }}</span>
          </div>
          <p class="card-comment">{{ record.comment }}</p>
          <div class="card-tags">
            <span v-for="tag in record.tags.slice(0, 3)" :key="`${record.id}-${tag}`">{{ tag }}</span>
          </div>
          <div class="card-actions">
            <button class="action-btn primary" :disabled="visitedIds.has(record.id)" type="button" @click="checkInRecord(record)">
              {{ visitedIds.has(record.id) ? 'Checked In' : 'Check In' }}
            </button>
            <button class="action-btn secondary" type="button" @click="viewRecord(record.id)">View Details</button>
          </div>
        </div>
      </article>

      <article v-if="filtered.length === 0" class="explore-card empty-card">
        <h3>No Places Available to Explore</h3>
        <p>No places match your current filters. Try adjusting your selection or add new Records from the Records list.</p>
      </article>
    </section>

    <section class="wishlist-section">
      <article class="wishlist-panel">
        <div class="section-head">
          <div>
            <p class="eyebrow">WISHLIST</p>
            <h2>Places to Visit</h2>
          </div>
          <span>{{ store.wishlistCount }} items</span>
        </div>
        <div class="wishlist-items">
          <article v-for="item in store.wishlist.slice(0, 6)" :key="item.id" class="wish-item" :data-testid="`city-wish-explore-${item.id}`">
            <div>
              <strong>{{ item.name }}</strong>
              <p>{{ item.zoneName }} · {{ item.reason }}</p>
              <div class="wish-tags">
                <span v-for="tag in item.tags.slice(0, 2)" :key="`${item.id}-${tag}`">{{ tag }}</span>
              </div>
            </div>
            <button class="wish-btn" :disabled="convertingId === item.id" type="button" @click="convertWishlist(item.id)">
              {{ convertingId === item.id ? 'Converting...' : 'Mark as Checked In' }}
            </button>
          </article>
          <article v-if="store.wishlist.length === 0" class="wish-item empty">
            Wishlist is empty. Go explore more new Places!
          </article>
        </div>
      </article>
    </section>

    <footer class="page-footer">
      <p>Place data changes with each refresh. After checking in, you can browse by theme on the Tags page.</p>
    </footer>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useSoulLeatherStore } from '@/apps/soul-leather/stores/soulLeather'

  const router = useRouter()
  const store = useSoulLeatherStore()
  const activeTab = ref('all')
  const convertingId = ref('')

  const pageVars = computed(() => ({
    '--city-accent': store.sessionMeta.accent || '#c46f43',
    '--city-ink': store.sessionMeta.ink || '#4a352b',
    '--city-paper': store.sessionMeta.paper || '#f8efdf',
  }))

  const visitedIds = computed(() => new Set(store.records.map(r => r.id)))

  const tabList = computed(() => {
    return [
      { value: 'all', label: 'All' },
      ...store.placeTypes.map(tp => ({ value: tp.id, label: `${tp.emoji} ${tp.name}` })),
    ]
  })

  const filtered = computed(() => {
    if (activeTab.value === 'all') return store.records.slice(0, 12)
    return store.records.filter(r => r.typeId === activeTab.value)
  })

  function typeEmoji (typeId = '') {
    return store.typeMap[typeId]?.emoji || '📍'
  }

  function photoGradient (tone = '') {
    const map = {
      'Film Orange': 'linear-gradient(135deg, #e8a87c, #d4794a)',
      'Leather Brown': 'linear-gradient(135deg, #a07c5a, #6b4e3e)',
      'Urban Gray': 'linear-gradient(135deg, #8a8a8a, #5a5a5a)',
      'Night Blue': 'linear-gradient(135deg, #4a6fa5, #2d4a7a)',
      'Film Green': 'linear-gradient(135deg, #5a8a6a, #3a6a4a)',
      'Morning Mist Purple': 'linear-gradient(135deg, #9a7ab0, #6a5a80)',
    }
    return map[tone] || 'linear-gradient(135deg, #c46f43, #a05a30)'
  }

  function checkInRecord () {
  // Records shown here are already "checked in" since they come from store.records
  // This button serves as a visual indicator
  }

  function viewRecord (id = '') {
    router.push(`/apps/soul-leather/record/${id}`)
  }

  async function convertWishlist (wishlistId = '') {
    convertingId.value = wishlistId
    await store.convertWishlistItem(wishlistId)
    convertingId.value = ''
  }

  onMounted(async () => {
    await store.startSession()
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/soul-leather')) {
      store.endSession()
    }
  })
</script>

<style scoped>
.explore-shell {
  min-height: 100%;
  padding: 22px;
  color: var(--city-ink);
  background:
    radial-gradient(circle at 20% 78%, color-mix(in srgb, var(--city-accent) 12%, transparent), transparent 32%),
    linear-gradient(180deg, var(--city-paper) 0%, #ede3d7 100%);
}

.explore-header {
  border-radius: 28px;
  padding: 22px;
  background: rgba(255, 251, 245, 0.92);
  box-shadow: 0 18px 38px rgba(40, 28, 20, 0.1);
  display: flex;
  justify-content: space-between;
  gap: 16px;
}
.explore-header h1 { margin: 0; }
.explore-header p { margin: 4px 0 0; color: #7f6555; }

.header-actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
  align-content: start;
}
.header-actions button {
  border: none;
  cursor: pointer;
  border-radius: 999px;
  padding: 10px 16px;
  font-weight: 600;
  color: #fff8f1;
  background: linear-gradient(135deg, var(--city-accent), color-mix(in srgb, var(--city-accent) 60%, #7a5440 40%));
}

.explore-stats {
  margin-top: 16px;
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.explore-stat {
  border-radius: 18px;
  padding: 16px;
  text-align: center;
  background: rgba(255, 251, 245, 0.88);
  box-shadow: 0 10px 22px rgba(40, 28, 20, 0.08);
}

.es-num {
  display: block;
  font-size: 26px;
  font-weight: 800;
  color: var(--city-accent);
}

.es-label {
  display: block;
  font-size: 0.8rem;
  color: #7f6555;
  margin-top: 4px;
}

.tab-bar {
  margin-top: 14px;
  display: flex;
  gap: 8px;
  overflow-x: auto;
  padding-bottom: 4px;
}

.tab-btn {
  padding: 8px 16px;
  border-radius: 999px;
  border: 1px solid rgba(93, 67, 55, 0.15);
  background: rgba(255, 255, 255, 0.65);
  color: var(--city-ink);
  font-size: 0.88rem;
  cursor: pointer;
  white-space: nowrap;
}
.tab-btn.active {
  background: var(--city-accent);
  color: #fff;
  border-color: var(--city-accent);
}

.explore-grid {
  margin-top: 14px;
  display: grid;
  gap: 12px;
}

.explore-card {
  border-radius: 22px;
  overflow: hidden;
  background: rgba(255, 251, 245, 0.88);
  box-shadow: 0 12px 26px rgba(40, 28, 20, 0.08);
}

.card-photo {
  height: 140px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.photo-badge {
  font-size: 48px;
  filter: drop-shadow(0 2px 6px rgba(0,0,0,0.15));
}

.card-body { padding: 16px; }
.card-head { display: flex; justify-content: space-between; gap: 10px; align-items: start; }
.card-head h3 { margin: 0; }
.card-sub { margin: 4px 0 0; font-size: 0.85rem; color: #7f6555; }
.card-rating { color: #b76544; font-size: 0.9rem; }
.card-comment { margin: 8px 0 0; font-size: 0.9rem; line-height: 1.6; color: #6b4e42; }
.card-tags { display: flex; gap: 6px; flex-wrap: wrap; margin-top: 8px; }
.card-tags span {
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 0.8rem;
  background: rgba(196, 111, 67, 0.1);
}

.card-actions {
  display: flex;
  gap: 8px;
  margin-top: 12px;
}

.action-btn {
  flex: 1;
  padding: 10px;
  border-radius: 999px;
  border: none;
  font-weight: 600;
  font-size: 0.88rem;
  cursor: pointer;
}
.action-btn.primary {
  color: #fff;
  background: linear-gradient(135deg, var(--city-accent), color-mix(in srgb, var(--city-accent) 60%, #7a5440 40%));
}
.action-btn.primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}
.action-btn.secondary {
  color: var(--city-ink);
  background: rgba(255, 255, 255, 0.75);
  border: 1px solid rgba(93, 67, 55, 0.15);
}

.empty-card {
  text-align: center;
  padding: 32px;
}
.empty-card h3 { margin: 0 0 8px; color: #7f6555; }
.empty-card p { margin: 0 0 16px; color: #7f6555; }
.empty-card button {
  border: none;
  cursor: pointer;
  border-radius: 999px;
  padding: 10px 20px;
  font-weight: 600;
  color: #fff8f1;
  background: linear-gradient(135deg, var(--city-accent), color-mix(in srgb, var(--city-accent) 60%, #7a5440 40%));
}

.wishlist-section { margin-top: 16px; }

.wishlist-panel {
  border-radius: 26px;
  padding: 20px;
  background: rgba(255, 251, 245, 0.9);
  box-shadow: 0 14px 30px rgba(40, 28, 20, 0.08);
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}
.section-head h2 { margin: 0; }
.section-head .eyebrow { margin: 0; }

.wishlist-items {
  margin-top: 14px;
  display: grid;
  gap: 10px;
}

.wish-item {
  padding: 14px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.7);
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
}
.wish-item strong { display: block; margin-bottom: 4px; }
.wish-item p { margin: 0; font-size: 0.85rem; color: #7f6555; }
.wish-tags { display: flex; gap: 6px; margin-top: 6px; }
.wish-tags span {
  border-radius: 999px;
  padding: 3px 8px;
  font-size: 0.75rem;
  background: rgba(196, 111, 67, 0.1);
}
.wish-item.empty {
  justify-content: center;
  color: #7f6555;
  font-size: 0.9rem;
}
.wish-btn {
  border: none;
  cursor: pointer;
  border-radius: 999px;
  padding: 8px 14px;
  font-weight: 600;
  font-size: 0.82rem;
  color: #fff;
  background: linear-gradient(135deg, var(--city-accent), color-mix(in srgb, var(--city-accent) 60%, #7a5440 40%));
}
.wish-btn:disabled { opacity: 0.5; cursor: not-allowed; }

.page-footer {
  margin-top: 14px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.75);
  border-radius: 18px;
  box-shadow: 0 10px 20px rgba(32, 25, 18, 0.08);
  text-align: center;
  color: #7f6555;
  font-size: 0.85rem;
}

@media (max-width: 900px) {
  .explore-stats { grid-template-columns: repeat(2, 1fr); }
  .explore-header { flex-direction: column; }
}
@media (max-width: 500px) {
  .explore-stats { grid-template-columns: repeat(2, 1fr); }
}
</style>
