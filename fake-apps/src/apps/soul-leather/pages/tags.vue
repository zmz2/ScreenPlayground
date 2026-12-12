<template>
  <section class="tags-shell" :style="pageVars">
    <header class="tags-header">
      <div>
        <p class="eyebrow">TAGS & LISTS</p>
        <h1>Tags & Lists</h1>
        <p>Organize city footprints with Tags, filter memories by theme</p>
      </div>
      <div class="header-actions">
        <button type="button" @click="router.push('/apps/soul-leather')">Back to Records</button>
        <button type="button" @click="router.push('/apps/soul-leather/insights')">View Insights</button>
      </div>
    </header>

    <section class="tag-section">
      <article class="tag-panel">
        <div class="section-head">
          <div>
            <p class="eyebrow">TAG CLOUD</p>
            <h2>Tag Heat Cloud</h2>
          </div>
          <span class="tag-count">{{ store.tagCloud.length }} tags</span>
        </div>
        <div class="cloud-wrap" data-testid="city-tags-cloud">
          <span
            v-for="(tag, index) in store.tagCloud"
            :key="tag.name"
            class="cloud-tag"
            :class="{ 'cloud-active': activeTag === tag.name }"
            :data-testid="`city-tag-item-${index}`"
            :style="{ fontSize: `${tag.size + 2}px` }"
            @click="activeTag = activeTag === tag.name ? '' : tag.name"
          >
            {{ tag.name }} <small>{{ tag.count }}</small>
          </span>
          <span v-if="store.tagCloud.length === 0" class="cloud-empty">No tags yet. Add some tags to your check-in Records.</span>
        </div>
      </article>

      <article class="type-panel">
        <div class="section-head">
          <div>
            <p class="eyebrow">PLACE TYPES</p>
            <h2>Place Type Cards</h2>
          </div>
        </div>
        <div class="type-grid">
          <article
            v-for="tp in typeCards"
            :key="tp.id"
            class="type-block"
            :class="{ 'type-active': activeType === tp.id }"
            @click="activeType = activeType === tp.id ? '' : tp.id"
          >
            <span class="type-emoji">{{ tp.emoji }}</span>
            <strong>{{ tp.name }}</strong>
            <span class="type-count">{{ tp.count }} times</span>
            <span class="type-pct">{{ tp.pct }}%</span>
          </article>
        </div>
      </article>

      <article class="zone-panel">
        <div class="section-head">
          <div>
            <p class="eyebrow">ZONES</p>
            <h2>Zone List</h2>
          </div>
        </div>
        <div class="zone-list">
          <article
            v-for="zone in zoneCards"
            :key="zone.id"
            class="zone-block"
            :class="{ 'zone-active': activeZone === zone.id }"
            @click="activeZone = activeZone === zone.id ? '' : zone.id"
          >
            <div class="zone-info">
              <span class="zone-mark">{{ zone.mark }}</span>
              <span>{{ zone.name }}</span>
            </div>
            <span class="zone-count">{{ zone.count }} items</span>
          </article>
        </div>
      </article>
    </section>

    <section v-if="activeTag || activeType || activeZone" class="filter-result-panel">
      <div class="section-head">
        <div>
          <p class="eyebrow">FILTERED RESULTS</p>
          <h2>{{ filterTitle }}</h2>
        </div>
        <button class="ghost-btn" type="button" @click="clearFilter">Clear Filter</button>
      </div>
      <div class="result-list">
        <article
          v-for="record in filteredRecords"
          :key="record.id"
          class="result-card"
          :data-testid="`city-tag-result-${record.id}`"
          role="button"
          tabindex="0"
          @click="openRecord(record.id)"
        >
          <div class="result-top">
            <div>
              <h3>{{ record.name }}</h3>
              <p>{{ typeLabel(record.typeId) }} · {{ record.zoneName }} · {{ record.date }}</p>
            </div>
            <span class="rating">{{ '★'.repeat(record.rating) + '☆'.repeat(5 - record.rating) }}</span>
          </div>
          <p class="comment">{{ record.comment }}</p>
          <div class="result-meta">
            <span>{{ record.mood }}</span>
            <span v-for="tag in record.tags.slice(0, 3)" :key="`${record.id}-${tag}`">{{ tag }}</span>
          </div>
        </article>
        <article v-if="filteredRecords.length === 0" class="result-card empty">
          <h3>No matching Records found</h3>
          <p>Try different Tags, types or zones, or add new Records.</p>
        </article>
      </div>
    </section>

    <article class="mood-panel">
      <div class="section-head">
        <div>
          <p class="eyebrow">MOODS</p>
          <h2>Mood Map</h2>
        </div>
      </div>
      <div class="mood-grid">
        <article
          v-for="mood in moodCards"
          :key="mood.name"
          class="mood-block"
          :class="{ 'mood-active': activeMood === mood.name }"
          @click="activeMood = activeMood === mood.name ? '' : mood.name"
        >
          <span class="mood-emoji">{{ moodEmoji(mood.name) }}</span>
          <strong>{{ mood.name }}</strong>
          <span>{{ mood.count }} times</span>
        </article>
      </div>
    </article>

    <footer class="page-footer">
      <p>Click Tag, type or zone to filter related Records. Tags are automatically generated from check-in Records.</p>
    </footer>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useSoulLeatherStore } from '@/apps/soul-leather/stores/soulLeather'

  const router = useRouter()
  const store = useSoulLeatherStore()
  const activeTag = ref('')
  const activeType = ref('')
  const activeZone = ref('')
  const activeMood = ref('')

  const pageVars = computed(() => ({
    '--city-accent': store.sessionMeta.accent || '#c46f43',
    '--city-ink': store.sessionMeta.ink || '#4a352b',
    '--city-paper': store.sessionMeta.paper || '#f8efdf',
  }))

  const typeCounter = computed(() => {
    const c = new Map()
    for (const r of store.records) c.set(r.typeId, (c.get(r.typeId) || 0) + 1)
    return c
  })

  const typeCards = computed(() => {
    const total = store.records.length || 1
    return store.placeTypes.map(tp => ({
      ...tp,
      count: typeCounter.value.get(tp.id) || 0,
      pct: Math.round(((typeCounter.value.get(tp.id) || 0) / total) * 100),
    })).sort((a, b) => b.count - a.count)
  })

  const zoneCards = computed(() => {
    const c = new Map()
    for (const r of store.records) c.set(r.zoneId, (c.get(r.zoneId) || 0) + 1)
    return store.zones.map(z => ({
      ...z,
      count: c.get(z.id) || 0,
    })).sort((a, b) => b.count - a.count)
  })

  const moodCounter = computed(() => {
    const c = new Map()
    for (const r of store.records) c.set(r.mood, (c.get(r.mood) || 0) + 1)
    return c
  })

  const moodCards = computed(() => {
    return store.moodOptions
      .map(m => ({ name: m, count: moodCounter.value.get(m) || 0 }))
      .filter(m => m.count > 0)
      .sort((a, b) => b.count - a.count)
  })

  const filterTitle = computed(() => {
    if (activeTag.value) return `Records with Tag "${activeTag.value}"`
    if (activeType.value) {
      const tp = store.placeTypes.find(t => t.id === activeType.value)
      return tp ? `${tp.emoji} ${tp.name} Records` : 'Type Filter'
    }
    if (activeZone.value) {
      const z = store.zones.find(z => z.id === activeZone.value)
      return z ? `${z.mark} ${z.name} Records` : 'Zone Filter'
    }
    if (activeMood.value) return `Records with "${activeMood.value}" mood`
    return 'Filter Results'
  })

  const filteredRecords = computed(() => {
    let list = store.records
    if (activeTag.value) {
      list = list.filter(r => r.tags.includes(activeTag.value))
    }
    if (activeType.value) {
      list = list.filter(r => r.typeId === activeType.value)
    }
    if (activeZone.value) {
      list = list.filter(r => r.zoneId === activeZone.value)
    }
    if (activeMood.value) {
      list = list.filter(r => r.mood === activeMood.value)
    }
    return list
  })

  function clearFilter () {
    activeTag.value = ''
    activeType.value = ''
    activeZone.value = ''
    activeMood.value = ''
  }

  function typeLabel (typeId = '') {
    const type = store.typeMap[typeId]
    return type ? `${type.emoji} ${type.name}` : '📍 Place'
  }

  function moodEmoji (mood = '') {
    const map = { 'Solitude': '🧘', 'Stroll': '🚶', 'Recharge': '🔋', 'Photo': '📸', 'Friends': '👯', 'Rainy Night': '🌧️' }
    return map[mood] || '✨'
  }

  function openRecord (id = '') {
    router.push(`/apps/soul-leather/record/${id}`)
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
.tags-shell {
  min-height: 100%;
  padding: 22px;
  color: var(--city-ink);
  background:
    radial-gradient(circle at 16% 82%, color-mix(in srgb, var(--city-accent) 12%, transparent), transparent 32%),
    linear-gradient(180deg, var(--city-paper) 0%, #ede3d7 100%);
}

.tags-header {
  border-radius: 28px;
  padding: 22px;
  background: rgba(255, 251, 245, 0.92);
  box-shadow: 0 18px 38px rgba(40, 28, 20, 0.1);
  display: flex;
  justify-content: space-between;
  gap: 16px;
}
.tags-header h1 { margin: 0; }
.tags-header p { margin: 4px 0 0; color: #7f6555; }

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

.tag-section {
  margin-top: 16px;
  display: grid;
  gap: 14px;
}

.tag-panel,
.type-panel,
.zone-panel,
.mood-panel,
.filter-result-panel {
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

.tag-count {
  border-radius: 999px;
  padding: 5px 12px;
  font-size: 0.8rem;
  background: rgba(196, 111, 67, 0.12);
  color: var(--city-accent);
}

.cloud-wrap {
  margin-top: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: baseline;
}

.cloud-tag {
  padding: 5px 12px;
  border-radius: 999px;
  background: rgba(91, 67, 54, 0.06);
  cursor: pointer;
  transition: background 0.2s, transform 0.15s;
}
.cloud-tag:hover { background: rgba(196, 111, 67, 0.15); }
.cloud-tag.cloud-active { background: rgba(196, 111, 67, 0.25); transform: scale(1.05); }
.cloud-tag small { margin-left: 4px; font-size: 0.65em; color: #7f6555; }
.cloud-empty { color: #7f6555; font-size: 0.9rem; }

.type-grid {
  margin-top: 14px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
  gap: 10px;
}

.type-block {
  border-radius: 18px;
  padding: 16px;
  text-align: center;
  background: rgba(91, 67, 54, 0.06);
  cursor: pointer;
  transition: background 0.2s, box-shadow 0.15s;
  display: grid;
  gap: 4px;
}
.type-block:hover { background: rgba(196, 111, 67, 0.12); }
.type-block.type-active { background: rgba(196, 111, 67, 0.2); box-shadow: inset 0 0 0 2px var(--city-accent); }
.type-emoji { font-size: 32px; }
.type-block strong { font-size: 0.9rem; }
.type-count, .type-pct { font-size: 0.8rem; color: #7f6555; }

.zone-list {
  margin-top: 14px;
  display: grid;
  gap: 8px;
}

.zone-block {
  border-radius: 14px;
  padding: 12px 16px;
  background: rgba(91, 67, 54, 0.06);
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
  transition: background 0.2s;
}
.zone-block:hover { background: rgba(196, 111, 67, 0.1); }
.zone-block.zone-active { background: rgba(196, 111, 67, 0.2); }
.zone-info { display: flex; gap: 10px; align-items: center; }
.zone-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 26px;
  height: 26px;
  border-radius: 999px;
  background: rgba(91, 67, 54, 0.1);
  font-size: 0.75rem;
  font-weight: 700;
}
.zone-count { font-size: 0.85rem; color: #7f6555; }

.mood-grid {
  margin-top: 14px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(100px, 1fr));
  gap: 10px;
}

.mood-block {
  border-radius: 16px;
  padding: 16px;
  text-align: center;
  background: rgba(91, 67, 54, 0.06);
  cursor: pointer;
  transition: background 0.2s;
  display: grid;
  gap: 4px;
}
.mood-block:hover { background: rgba(196, 111, 67, 0.12); }
.mood-block.mood-active { background: rgba(196, 111, 67, 0.2); }
.mood-emoji { font-size: 28px; }
.mood-block strong { font-size: 0.9rem; }
.mood-block span { font-size: 0.8rem; color: #7f6555; }

.filter-result-panel { margin-top: 14px; }
.ghost-btn {
  border: none;
  cursor: pointer;
  border-radius: 999px;
  padding: 8px 14px;
  font-weight: 600;
  color: var(--city-ink);
  background: rgba(255, 255, 255, 0.75);
  border: 1px solid rgba(93, 67, 55, 0.2);
}

.result-list {
  margin-top: 14px;
  display: grid;
  gap: 10px;
}

.result-card {
  padding: 14px;
  border-radius: 18px;
  background: rgba(255, 255, 255, 0.75);
  cursor: pointer;
  display: grid;
  gap: 8px;
  transition: background 0.15s;
}
.result-card:hover { background: rgba(255, 255, 255, 0.92); }
.result-card h3 { margin: 0; }
.result-card p { margin: 0; font-size: 0.88rem; color: #7f6555; }
.result-top { display: flex; justify-content: space-between; align-items: start; gap: 10px; }
.rating { color: #b76544; }
.result-meta { display: flex; gap: 8px; flex-wrap: wrap; }
.result-meta span {
  border-radius: 999px;
  padding: 4px 10px;
  font-size: 0.8rem;
  background: rgba(196, 111, 67, 0.1);
}
.result-card.empty {
  text-align: center;
  padding: 24px;
}
.result-card.empty h3 { color: #7f6555; }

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

@media (max-width: 800px) {
  .tags-header { flex-direction: column; }
  .type-grid { grid-template-columns: repeat(3, 1fr); }
  .mood-grid { grid-template-columns: repeat(3, 1fr); }
}
@media (max-width: 500px) {
  .type-grid { grid-template-columns: repeat(2, 1fr); }
  .mood-grid { grid-template-columns: repeat(2, 1fr); }
}
</style>
