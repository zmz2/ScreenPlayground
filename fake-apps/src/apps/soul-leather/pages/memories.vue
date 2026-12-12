<template>
  <section class="memories-shell" data-testid="city-memories-shell" :style="pageVars">
    <header class="memories-header">
      <div>
        <p class="eyebrow">MEMORY NOTEBOOK</p>
        <h1>Memory Book</h1>
        <p>{{ store.sessionMeta.memoryPrompt }}</p>
        <p class="memory-subtitle">Convert wishlist Places to check-ins one by one. Lists and Routes update automatically.</p>
      </div>
      <div class="header-actions">
        <button data-testid="city-memories-back-home" type="button" @click="router.push('/apps/soul-leather')">Back to Records</button>
        <button type="button" @click="router.push('/apps/soul-leather/route')">Go to Route Page</button>
      </div>
    </header>

    <section class="memories-grid">
      <article class="timeline-card">
        <div class="section-head">
          <div>
            <p class="eyebrow">TIMELINE</p>
            <h2>Recent Memory Cards</h2>
          </div>
          <span data-testid="city-memory-count">{{ store.memoryCards.length }} cards</span>
        </div>
        <div class="memory-list" data-testid="city-memory-list">
          <article v-for="card in store.memoryCards" :key="card.id" class="memory-item">
            <div>
              <strong>{{ card.title }}</strong>
              <p>{{ card.subtitle }}</p>
            </div>
            <div class="memory-meta">
              <span>{{ card.mood }}</span>
              <span>{{ card.routeTitle }}</span>
              <span>{{ card.dateLabel }}</span>
            </div>
          </article>
        </div>
        <div class="timeline-groups">
          <article v-for="group in store.timelineGroups.slice(0, 4)" :key="group.label" class="timeline-group">
            <strong>{{ group.label }}</strong>
            <div class="group-tags">
              <span v-for="item in group.items.slice(0, 4)" :key="item.id">{{ item.name }}</span>
            </div>
          </article>
        </div>
      </article>

      <article class="plan-card">
        <div class="section-head compact">
          <div>
            <p class="eyebrow">NEXT STEPS</p>
            <h2>What to Do Next</h2>
          </div>
          <span class="plan-tag">Current Batch: {{ store.sessionMeta.batchLabel }}</span>
        </div>
        <ol class="plan-list">
          <li v-for="step in planSteps" :key="step.id">
            <strong>{{ step.title }}</strong>
            <p>{{ step.detail }}</p>
          </li>
        </ol>
      </article>
    </section>

    <section class="wishlist-grid">
      <article class="wishlist-card">
        <div class="section-head">
          <div>
            <p class="eyebrow">TO-VISIT LIST</p>
            <h2>Places to Visit</h2>
          </div>
          <span data-testid="city-wishlist-count">{{ store.wishlistCount }} items</span>
        </div>
        <div class="wishlist-list">
          <article v-for="item in store.wishlist" :key="item.id" class="wishlist-item" :data-testid="`city-wishlist-card-${item.id}`">
            <div>
              <strong>{{ item.name }}</strong>
              <p>{{ item.zoneName }} · {{ item.reason }}</p>
            </div>
            <div class="wish-meta">
              <span>{{ item.priority }} priority</span>
              <span>{{ item.moodHint }}</span>
            </div>
            <div class="tag-row">
              <span v-for="tag in item.tags" :key="`${item.id}-${tag}`">{{ tag }}</span>
            </div>
            <button :data-testid="`city-wishlist-convert-${item.id}`" :disabled="convertingId === item.id" type="button" @click="convertWishlist(item.id)">
              {{ convertingId === item.id ? 'Converting...' : 'Mark as Checked In' }}
            </button>
          </article>
          <article v-if="store.wishlist.length === 0" class="wishlist-item empty">
            Wishlist is cleared. Refresh the list or return to Records to add new entries.
          </article>
        </div>
      </article>

      <article class="plan-callout">
        <p class="eyebrow">TIPS</p>
        <h2>Connect Memories and Routes</h2>
        <ul>
          <li>{{ planReminder }}</li>
          <li>Pick the most revisit-worthy from recently converted Places and check if it fits your route.</li>
          <li>If today's pace is slow, leave an afternoon slot for two spots in the same zone.</li>
        </ul>
      </article>
    </section>

    <footer class="page-footer">
      <p data-testid="city-memories-status">{{ statusText }}</p>
    </footer>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useSoulLeatherStore } from '@/apps/soul-leather/stores/soulLeather'

  const router = useRouter()
  const store = useSoulLeatherStore()
  const statusText = ref('After converting wishlist to check-ins, Records list, Route page and timeline update together.')
  const convertingId = ref('')

  const pageVars = computed(() => ({
    '--city-accent': store.sessionMeta.accent || '#c46f43',
    '--city-ink': store.sessionMeta.ink || '#4a352b',
  }))

  const featuredRoute = computed(() => store.routeCards.find(route => route.id === store.sessionMeta.featuredRouteId) || store.routeCards[0] || null)
  const planSteps = computed(() => [
    {
      id: 'plan-1',
      title: 'Check Main Route First',
      detail: `Continue "${featuredRoute.value?.title || 'Current Route'}" and complete reviews and Tags for the last ${featuredRoute.value?.stopCount || 0} spots.`,
    },
    {
      id: 'plan-2',
      title: 'Convert Wishlist to Memories',
      detail: store.wishlist.length > 0 ? `Take the highest priority ${store.wishlist[0].name}, convert to check-in and write a mood note in the memory card.` : 'No pending wishlist items. Consider adding a new Place to visit.',
    },
    {
      id: 'plan-3',
      title: 'Record Continuity',
      detail: `Use ${store.favoriteZone?.name || 'main zone'} as a review anchor and confirm Records list stats match Route stops.`,
    },
  ])

  const planReminder = computed(() => {
    const latest = store.activityFeed[0]
    if (latest) {
      return `Latest Record Tip: ${latest.text}`
    }
    return 'When no new reminders, Tags in memories can suggest priorities.'
  })

  onMounted(async () => {
    await store.startSession()
    store.markMemoriesViewed(typeof window !== 'undefined' && window.innerWidth <= 768 ? 'mobile' : 'desktop')
  })

  onBeforeRouteLeave(to => {
    if (!String(to.path || '').startsWith('/apps/soul-leather')) {
      store.endSession()
    }
  })

  async function convertWishlist (wishlistId = '') {
    convertingId.value = wishlistId
    const record = await store.convertWishlistItem(wishlistId)
    convertingId.value = ''
    if (!record) {
      statusText.value = 'Conversion failed. Please retry.'
      return
    }
    statusText.value = `${record.name} has been converted to check-in. See the changes in Records list.`
  }
</script>

<style scoped>
.memories-shell {
  min-height: 100%;
  padding: 22px;
  color: var(--city-ink);
  background:
    radial-gradient(circle at 82% 16%, color-mix(in srgb, var(--city-accent) 18%, transparent), transparent 28%),
    linear-gradient(180deg, #fff8ef 0%, #f5ebdf 100%);
}

.memories-header,
.timeline-card,
.plan-card,
.wishlist-card,
.plan-callout {
  border-radius: 30px;
  background: rgba(255, 251, 245, 0.92);
  box-shadow: 0 20px 42px rgba(35, 25, 20, 0.12);
  padding: 24px;
}

.memories-header {
  display: flex;
  justify-content: space-between;
  gap: 18px;
}

.memory-subtitle {
  margin-top: 6px;
  color: #6b4e42;
}

.header-actions {
  gap: 10px;
  display: flex;
  flex-wrap: wrap;
}

.header-actions button {
  border: none;
  cursor: pointer;
  border-radius: 999px;
  padding: 12px 16px;
  font-weight: 600;
  color: #fff8ef;
  background: linear-gradient(135deg, var(--city-accent), color-mix(in srgb, var(--city-accent) 55%, #7b5c49 45%));
}

.memories-grid {
  margin-top: 18px;
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(0, 0.8fr);
  gap: 18px;
}

.section-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
}

.section-head.compact {
  align-items: center;
}

.memory-list,
.timeline-groups,
.wishlist-list {
  display: grid;
  gap: 14px;
  margin-top: 16px;
}

.memory-item,
.wishlist-item,
.timeline-group {
  padding: 16px;
  border-radius: 22px;
  background: rgba(255, 255, 255, 0.85);
}

.memory-meta,
.wish-meta,
.tag-row {
  gap: 8px;
  flex-wrap: wrap;
  display: flex;
  margin-top: 8px;
}

.group-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.group-tags span,
.tag-row span {
  border-radius: 999px;
  padding: 6px 10px;
  background: color-mix(in srgb, var(--city-accent) 40%, #f3ece2 60%);
}

.plan-card h2,
.wishlist-card h2,
.plan-callout h2 {
  margin: 0;
}

.plan-list {
  list-style: none;
  padding: 0;
  margin: 12px 0 0;
  display: grid;
  gap: 12px;
}

.plan-list li {
  padding: 12px;
  border-radius: 18px;
  background: rgba(79, 53, 43, 0.06);
}

.plan-tag {
  border-radius: 999px;
  padding: 6px 12px;
  font-size: 0.85rem;
  background: color-mix(in srgb, var(--city-accent) 75%, #7b5c49 25%);
  color: #fff8ef;
}

.wishlist-grid {
  margin-top: 18px;
  display: grid;
  grid-template-columns: minmax(0, 0.9fr) minmax(0, 0.6fr);
  gap: 18px;
}

.wishlist-card {
  display: flex;
  flex-direction: column;
}

.wishlist-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.wishlist-item button {
  border: none;
  border-radius: 999px;
  padding: 10px 14px;
  font-weight: 600;
  background: linear-gradient(135deg, var(--city-accent), color-mix(in srgb, var(--city-accent) 55%, #7b5c49 45%));
  color: #fff8ef;
  cursor: pointer;
}

.wishlist-item button:disabled {
  opacity: 0.65;
  cursor: not-allowed;
}

.plan-callout ul {
  margin: 12px 0 0;
  padding-left: 18px;
  display: grid;
  gap: 10px;
}

.plan-callout li {
  font-size: 0.95rem;
}

.page-footer {
  margin-top: 18px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.8);
  border-radius: 20px;
  box-shadow: 0 12px 24px rgba(32, 25, 18, 0.1);
}

@media (max-width: 1100px) {
  .memories-grid,
  .wishlist-grid {
    grid-template-columns: 1fr;
  }
}

@media (max-width: 720px) {
  .memories-header {
    flex-direction: column;
    align-items: flex-start;
  }

  .header-actions {
    width: 100%;
    justify-content: space-between;
  }
}
</style>
