<template>
  <section class="insight-shell" :style="pageVars">
    <header class="insight-header">
      <div>
        <p class="eyebrow">CITY INSIGHTS</p>
        <h1>City Explore Insights</h1>
        <p>Your roaming preferences and city observations</p>
      </div>
      <div class="header-actions">
        <button type="button" @click="router.push('/apps/soul-leather')">Back to Records</button>
        <button type="button" @click="router.push('/apps/soul-leather/route')">Go to Route Page</button>
      </div>
    </header>

    <section class="insight-top-stats">
      <article class="stat-block">
        <span class="stat-num">{{ store.totalCount }}</span>
        <span class="stat-label">Total Check-ins</span>
      </article>
      <article class="stat-block">
        <span class="stat-num">{{ store.routes.length }}</span>
        <span class="stat-label">Routes</span>
      </article>
      <article class="stat-block">
        <span class="stat-num">{{ store.averageRating }}</span>
        <span class="stat-label">Avg Rating</span>
      </article>
      <article class="stat-block">
        <span class="stat-num">{{ moodDiversity }}</span>
        <span class="stat-label">Mood Diversity</span>
      </article>
      <article class="stat-block">
        <span class="stat-num">{{ revisitRate }}%</span>
        <span class="stat-label">Revisit Rate</span>
      </article>
      <article class="stat-block">
        <span class="stat-num">{{ explorationScore }}</span>
        <span class="stat-label">Explore Score</span>
      </article>
    </section>

    <section class="insight-sections">
      <article class="insight-panel zone-insight">
        <div class="section-head">
          <div>
            <p class="eyebrow">ZONE PREFERENCES</p>
            <h2>Your Favorite Zones</h2>
          </div>
        </div>
        <div class="zone-bars">
          <article v-for="zone in zoneStats" :key="zone.id" class="zone-bar-row">
            <div class="zone-bar-info">
              <span class="zone-bar-mark">{{ zone.mark }}</span>
              <span>{{ zone.name }}</span>
              <span class="zone-bar-count">{{ zone.count }} times</span>
            </div>
            <div class="zone-bar-track">
              <div class="zone-bar-fill" :style="{ width: `${zone.pct}%` }" />
            </div>
          </article>
        </div>
        <div class="zone-conclusion">
          <p>Conclusion: You recently prefer <strong>{{ store.favoriteZone?.name || 'no clear preference' }}</strong> zone.
            {{ store.favoriteZone ? `Visited ${store.favoriteZone.count} times. Try exploring new Places nearby.` : 'No clear preference yet, keep exploring.' }}</p>
        </div>
      </article>

      <article class="insight-panel mood-insight">
        <div class="section-head">
          <div>
            <p class="eyebrow">MOOD THEME</p>
            <h2>Your Roaming Mood Distribution</h2>
          </div>
        </div>
        <div class="mood-cloud">
          <span v-for="mood in moodStats" :key="mood.name" class="mood-tag" :style="{ fontSize: `${mood.size}px` }">
            {{ mood.name }} ×{{ mood.count }}
          </span>
        </div>
        <div class="mood-conclusion">
          <p>Your mood theme leans toward <strong>{{ topMood }}</strong> Route.
            {{ moodSuggestion }}</p>
        </div>
      </article>

      <article class="insight-panel type-insight">
        <div class="section-head">
          <div>
            <p class="eyebrow">PLACE TYPES</p>
            <h2>What Do You Like to Explore</h2>
          </div>
        </div>
        <div class="type-grid">
          <article v-for="tp in typeStats" :key="tp.id" class="type-card">
            <span class="type-emoji">{{ tp.emoji }}</span>
            <strong>{{ tp.name }}</strong>
            <span>{{ tp.count }} times</span>
          </article>
        </div>
        <div class="type-conclusion">
          <p>{{ typeConclusion }}</p>
        </div>
      </article>

      <article class="insight-panel rating-insight">
        <div class="section-head">
          <div>
            <p class="eyebrow">RATING DISTRIBUTION</p>
            <h2>Your Rating Habits</h2>
          </div>
        </div>
        <div class="rating-bars">
          <article v-for="rv in ratingDistribution" :key="rv.stars" class="rating-row">
            <span class="rating-stars">{{ '★'.repeat(rv.stars) }}{{ '☆'.repeat(5 - rv.stars) }}</span>
            <div class="rating-track">
              <div class="rating-fill" :style="{ width: `${rv.pct}%` }" />
            </div>
            <span class="rating-count">{{ rv.count }}</span>
          </article>
        </div>
        <div class="rating-conclusion">
          <p>{{ ratingConclusion }}</p>
        </div>
      </article>

      <article class="insight-panel tag-insight">
        <div class="section-head">
          <div>
            <p class="eyebrow">TAG HEAT</p>
            <h2>Your Most Used Tags</h2>
          </div>
        </div>
        <div class="tag-heat-map">
          <span v-for="tag in store.tagCloud" :key="tag.name" class="heat-tag" :style="{ fontSize: `${tag.size + 2}px` }">
            {{ tag.name }} <small>{{ tag.count }}</small>
          </span>
        </div>
      </article>

      <article class="insight-panel timeline-insight">
        <div class="section-head">
          <div>
            <p class="eyebrow">TIME PATTERNS</p>
            <h2>When Do You Roam Most</h2>
          </div>
        </div>
        <div class="weekday-bars">
          <article v-for="day in weekdayStats" :key="day.label" class="weekday-row">
            <span class="weekday-label">{{ day.label }}</span>
            <div class="weekday-track">
              <div class="weekday-fill" :style="{ width: `${day.pct}%` }" />
            </div>
            <span class="weekday-count">{{ day.count }}</span>
          </article>
        </div>
        <div class="weekday-conclusion">
          <p>{{ weekdayConclusion }}</p>
        </div>
      </article>
    </section>

    <article class="analysis-lab-panel">
      <div class="section-head">
        <div>
          <p class="eyebrow">ANALYSIS LAB</p>
          <h2>Visit Analysis & Recommendation Tools</h2>
        </div>
      </div>
      <p class="export-desc">Trigger analysis actions, tag/category correlations, seasonal trend computations and recommendation generation based on your visit history.</p>
      <div class="lab-grid">
        <button data-testid="city-lab-navigate-discovery" type="button" @click="store.navigateToDiscovery()">Navigate to Discovery</button>
        <button data-testid="city-lab-navigate-reviews" type="button" @click="store.navigateToReviews()">Navigate to Reviews</button>
        <button data-testid="city-lab-identify-highest-rated" type="button" @click="store.identifyHighestRated()">Identify Highest Rated</button>
        <button data-testid="city-lab-select-category" type="button" @click="store.selectCategory('cafe')">Select Category</button>
        <button data-testid="city-lab-sort-alpha" type="button" @click="store.sortLocationsAlphabetically()">Sort Alphabetically</button>
        <button data-testid="city-lab-select-location" type="button" @click="store.selectLocation()">Select Location</button>
        <button data-testid="city-lab-identify-top-category" type="button" @click="store.identifyTopCategory()">Identify Top Category</button>
        <button data-testid="city-lab-filter-by-rating" type="button" @click="store.filterByRating(4)">Filter by Rating</button>
        <button data-testid="city-lab-filter-same-category" type="button" @click="store.filterSameCategory('cafe')">Filter Same Category</button>
        <button data-testid="city-lab-select-cafe-category" type="button" @click="store.selectCafeCategory()">Select Cafe Category</button>
        <button data-testid="city-lab-identify-target-cafes" type="button" @click="store.identifyTargetCafes()">Identify Target Cafes</button>
        <button data-testid="city-lab-identify-top-5-tags" type="button" @click="store.identifyTop5Tags()">Identify Top 5 Tags</button>
        <button data-testid="city-lab-identify-cross-category-tags" type="button" @click="store.identifyCrossCategoryTags()">Identify Cross-Category Tags</button>
        <button data-testid="city-lab-identify-best-rated-season" type="button" @click="store.identifyBestRatedSeason()">Identify Best Rated Season</button>
        <button data-testid="city-lab-identify-most-active-season" type="button" @click="store.identifyMostActiveSeason()">Identify Most Active Season</button>
        <button data-testid="city-lab-review-visit-history" type="button" @click="store.reviewVisitHistory()">Review Visit History</button>
        <button data-testid="city-lab-calculate-category-averages" type="button" @click="store.calculateCategoryAverages()">Calculate Category Averages</button>
        <button data-testid="city-lab-find-unvisited-high-rated" type="button" @click="store.findUnvisitedHighRated()">Find Unvisited High Rated</button>
        <button data-testid="city-lab-note-visit-details" type="button" @click="store.noteVisitDetails()">Note Visit Details</button>
        <button data-testid="city-lab-compare-location-tags" type="button" @click="store.compareLocationTags()">Compare Location Tags</button>
        <button data-testid="city-lab-discover-nearby" type="button" @click="store.discoverNearbyLocations()">Discover Nearby Locations</button>
        <button data-testid="city-lab-exclude-visited" type="button" @click="store.excludeVisited()">Exclude Visited</button>
        <button data-testid="city-lab-write-reviews-for-all" type="button" @click="store.writeReviewsForAll()">Write Reviews For All</button>
        <button data-testid="city-lab-assign-ratings" type="button" @click="store.assignRatings()">Assign Ratings</button>
        <button data-testid="city-lab-tag-all-cafes" type="button" @click="store.tagAllCafes()">Tag All Cafes</button>
        <button data-testid="city-lab-calculate-average-rating" type="button" @click="store.calculateAverageRating()">Calculate Average Rating</button>
        <button data-testid="city-lab-create-tour-summary" type="button" @click="store.createTourSummary()">Create Tour Summary</button>
        <button data-testid="city-lab-save-summary-note" type="button" @click="store.saveSummaryNote()">Save Summary Note</button>
        <button data-testid="city-lab-retrieve-visited-locations" type="button" @click="store.retrieveVisitedLocations()">Retrieve Visited Locations</button>
        <button data-testid="city-lab-build-tag-frequency-map" type="button" @click="store.buildTagFrequencyMap()">Build Tag Frequency Map</button>
        <button data-testid="city-lab-calculate-category-correlations" type="button" @click="store.calculateCategoryCorrelations()">Calculate Category Correlations</button>
        <button data-testid="city-lab-find-recommended-location" type="button" @click="store.findRecommendedLocation()">Find Recommended Location</button>
        <button data-testid="city-lab-generate-analysis-report" type="button" @click="store.generateAnalysisReport()">Generate Analysis Report</button>
        <button data-testid="city-lab-save-report" type="button" @click="store.saveReport()">Save Report</button>
        <button data-testid="city-lab-retrieve-12-month-visits" type="button" @click="store.retrieve12MonthVisits()">Retrieve 12-Month Visits</button>
        <button data-testid="city-lab-group-by-season" type="button" @click="store.groupBySeason()">Group By Season</button>
        <button data-testid="city-lab-calculate-seasonal-metrics" type="button" @click="store.calculateSeasonalMetrics()">Calculate Seasonal Metrics</button>
        <button data-testid="city-lab-analyze-category-patterns" type="button" @click="store.analyzeCategoryPatterns()">Analyze Category Patterns</button>
        <button data-testid="city-lab-find-top-location-best-season" type="button" @click="store.findTopLocationInBestSeason()">Find Top Location In Best Season</button>
        <button data-testid="city-lab-generate-trend-report" type="button" @click="store.generateTrendReport()">Generate Trend Report</button>
        <button data-testid="city-lab-write-review" type="button" @click="store.writeReview({})">Write Review</button>
        <button data-testid="city-lab-assign-rating" type="button" @click="store.assignRating({})">Assign Rating</button>
        <button data-testid="city-lab-assign-tags" type="button" @click="store.assignTags({})">Assign Tags</button>
      </div>
    </article>

    <article class="insight-export-panel">
      <div class="section-head">
        <div>
          <p class="eyebrow">CITY JOURNAL</p>
          <h2>Export Your Roaming Archive</h2>
        </div>
      </div>
      <p class="export-desc">Compile current city's check-in Records, Routes, Tag preferences and insights into a readable city journal.</p>
      <div class="export-actions">
        <button type="button" @click="exportJournal('text')">Export as Text Journal</button>
        <button class="ghost-btn" type="button" @click="exportJournal('json')">Export as JSON Archive</button>
      </div>
    </article>

    <footer class="page-footer">
      <p>Insights update automatically with each check-in and recalculate after refreshing the city list.</p>
    </footer>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { onBeforeRouteLeave, useRouter } from 'vue-router'
  import { useSoulLeatherStore } from '@/apps/soul-leather/stores/soulLeather'

  const router = useRouter()
  const store = useSoulLeatherStore()

  const pageVars = computed(() => ({
    '--city-accent': store.sessionMeta.accent || '#c46f43',
    '--city-ink': store.sessionMeta.ink || '#4a352b',
    '--city-paper': store.sessionMeta.paper || '#f8efdf',
  }))

  const zoneStats = computed(() => {
    const counter = new Map()
    for (const r of store.records) {
      counter.set(r.zoneId, (counter.get(r.zoneId) || 0) + 1)
    }
    const total = store.records.length || 1
    return store.zones
      .filter(z => counter.has(z.id))
      .map(z => ({ ...z, count: counter.get(z.id), pct: Math.round((counter.get(z.id) / total) * 100) }))
      .sort((a, b) => b.count - a.count)
  })

  const moodCounter = computed(() => {
    const c = new Map()
    for (const r of store.records) c.set(r.mood, (c.get(r.mood) || 0) + 1)
    return c
  })

  const topMood = computed(() => {
    const entries = [...moodCounter.value.entries()].sort((a, b) => b[1] - a[1])
    return entries[0]?.[0] || 'Stroll'
  })

  const moodStats = computed(() => {
    const entries = [...moodCounter.value.entries()].sort((a, b) => b[1] - a[1])
    const max = entries[0]?.[1] || 1
    return entries.map(([name, count]) => ({ name, count, size: Math.round(14 + (count / max) * 16) }))
  })

  const moodDiversity = computed(() => moodCounter.value.size)

  const revisitRate = computed(() => {
    if (store.records.length === 0) return 0
    return Math.round((store.records.filter(r => r.wantAgain).length / store.records.length) * 100)
  })

  const explorationScore = computed(() => {
    const zoneCount = new Set(store.records.map(r => r.zoneId)).size
    const typeCount = new Set(store.records.map(r => r.typeId)).size
    return Math.min(10, Math.round(zoneCount * 1.5 + typeCount * 0.8))
  })

  const moodSuggestion = computed(() => {
    const m = topMood.value
    if (m === 'Solitude') return 'Find more quiet corners like small bookshops or riverside walks.'
    if (m === 'Stroll') return 'Try walking routes along the same zone, connecting more spots.'
    if (m === 'Recharge') return 'Focus on cafes and parks - they are your energy stations.'
    if (m === 'Photo') return 'Explore new Places during good lighting hours for great shots.'
    if (m === 'Friends') return 'Pick a few highly-rated Places for your next gathering.'
    if (m === 'Rainy Night') return 'Places visited on rainy nights have special atmosphere, worth revisiting.'
    return 'Keep up the exploring rhythm.'
  })

  const typeStats = computed(() => {
    const c = new Map()
    for (const r of store.records) c.set(r.typeId, (c.get(r.typeId) || 0) + 1)
    return store.placeTypes
      .filter(t => c.has(t.id))
      .map(t => ({ ...t, count: c.get(t.id) }))
      .sort((a, b) => b.count - a.count)
  })

  const typeConclusion = computed(() => {
    if (typeStats.value.length === 0) return 'No type preference data yet. Visit more different types of Places.'
    const top = typeStats.value[0]
    const second = typeStats.value[1]
    let text = `You visited most: ${top.emoji} ${top.name}, ${top.count} times.`
    if (second) text += ` Second: ${second.emoji} ${second.name}, ${second.count} times.`
    text += typeStats.value.length >= 3
      ? ' Your explore types are diverse. Keep it up.'
      : ' Types are somewhat concentrated. Try new types of Places.'
    return text
  })

  const ratingDistribution = computed(() => {
    const c = [0, 0, 0, 0, 0]
    for (const r of store.records) {
      const s = Math.max(1, Math.min(5, Math.round(r.rating)))
      c[s - 1]++
    }
    const max = Math.max(...c, 1)
    return [5, 4, 3, 2, 1].map(stars => ({
      stars,
      count: c[stars - 1],
      pct: Math.round((c[stars - 1] / max) * 100),
    }))
  })

  const ratingConclusion = computed(() => {
    const dist = ratingDistribution.value
    const high = dist[0].count + dist[1].count
    const low = dist[3].count + dist[4].count
    if (high > low) return 'You tend to give high ratings, meaning you pick good places. Try exploring some unfamiliar zones.'
    if (low > high) return 'Relatively strict ratings indicate you have high quality standards. Review reasons for low scores.'
    return 'Your rating distribution is balanced. You are an objective observer.'
  })

  const weekdayStats = computed(() => {
    const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    const c = [0, 0, 0, 0, 0, 0, 0]
    for (const r of store.records) {
      try {
        const d = new Date(r.date).getDay()
        c[d]++
      } catch { /* skip */ }
    }
    const max = Math.max(...c, 1)
    return days.map((label, i) => ({ label, count: c[i], pct: Math.round((c[i] / max) * 100) }))
  })

  const weekdayConclusion = computed(() => {
    const sorted = [...weekdayStats.value].sort((a, b) => b.count - a.count)
    const top = sorted[0]
    if (top.count === 0) return 'Not enough time data yet.'
    if (top.label === 'Sat' || top.label === 'Sun') return `Weekends are your main roaming time. ${top.label} has ${top.count} visits, good for long trips.`
    return `${top.label} is your most active day with ${top.count} visits. You are good at using weekday time to explore the city.`
  })

  function buildJournalText () {
    const lines = [
      `City Journal — ${store.sessionMeta.cityLabel}`,
      `Batch: ${store.sessionMeta.batchLabel}`,
      `Generated: ${new Date().toLocaleString('en-US')}`,
      '',
      '--- Overview ---',
      `Total Check-ins: ${store.totalCount}`,
      `Routes: ${store.routes.length}`,
      `Avg Rating: ${store.averageRating}`,
      `Revisit Rate: ${revisitRate.value}%`,
      '',
      '--- Zone Preferences ---',
      ...zoneStats.value.map(z => `${z.mark} ${z.name}: ${z.count} times`),
      '',
      '--- Mood Distribution ---',
      ...moodStats.value.map(m => `${m.name}: ${m.count} times`),
      '',
      '--- Place Types ---',
      ...typeStats.value.map(t => `${t.emoji} ${t.name}: ${t.count} times`),
      '',
      '--- Tag Heat ---',
      ...store.tagCloud.slice(0, 10).map(t => `${t.name}: ${t.count}`),
      '',
      '--- Check-in Records ---',
      ...store.records.map(r => `· ${r.name} | ${r.zoneName} | ${r.mood} | ${'★'.repeat(r.rating)} | ${r.date}`),
    ]
    return lines.join('\n')
  }

  function exportJournal (format = 'text') {
    if (format === 'json') {
      const data = {
        city: store.sessionMeta.cityLabel,
        batch: store.sessionMeta.batchLabel,
        exportedAt: new Date().toISOString(),
        stats: {
          total: store.totalCount,
          routes: store.routes.length,
          avgRating: store.averageRating,
          revisitRate: revisitRate.value,
          explorationScore: explorationScore.value,
        },
        records: store.records.map(r => ({
          name: r.name,
          zone: r.zoneName,
          type: r.typeId,
          rating: r.rating,
          mood: r.mood,
          tags: r.tags,
          comment: r.comment,
          date: r.date,
        })),
        routes: store.routes.map(r => ({ title: r.title, stops: r.recordIds.length })),
      }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `city-journal-${Date.now()}.json`
      a.click()
      URL.revokeObjectURL(url)
    } else {
      const text = buildJournalText()
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `city-journal-${Date.now()}.txt`
      a.click()
      URL.revokeObjectURL(url)
    }
  }
</script>

<style scoped>
.insight-shell {
  min-height: 100%;
  padding: 22px;
  color: var(--city-ink);
  background:
    radial-gradient(circle at 12% 88%, color-mix(in srgb, var(--city-accent) 15%, transparent), transparent 32%),
    radial-gradient(circle at 88% 12%, rgba(98, 74, 59, 0.08), transparent 28%),
    linear-gradient(180deg, var(--city-paper) 0%, #ede3d7 100%);
}

.insight-header {
  border-radius: 28px;
  padding: 22px;
  background: rgba(255, 251, 245, 0.92);
  box-shadow: 0 18px 38px rgba(40, 28, 20, 0.1);
  display: flex;
  justify-content: space-between;
  gap: 16px;
}

.insight-header h1 { margin: 0; }
.insight-header p { margin: 4px 0 0; color: #7f6555; }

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

.insight-top-stats {
  margin-top: 16px;
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  gap: 10px;
}

.stat-block {
  border-radius: 20px;
  padding: 16px;
  text-align: center;
  background: rgba(255, 251, 245, 0.9);
  box-shadow: 0 12px 24px rgba(40, 28, 20, 0.08);
}

.stat-num {
  display: block;
  font-size: 28px;
  font-weight: 800;
  color: var(--city-accent);
}

.stat-label {
  display: block;
  font-size: 0.8rem;
  color: #7f6555;
  margin-top: 4px;
}

.insight-sections {
  margin-top: 16px;
  display: grid;
  gap: 16px;
}

.insight-panel {
  border-radius: 26px;
  padding: 20px;
  background: rgba(255, 251, 245, 0.9);
  box-shadow: 0 14px 30px rgba(40, 28, 20, 0.08);
}

.section-head h2 { margin: 0; }
.section-head .eyebrow { margin: 0; }

.zone-bars { margin-top: 14px; display: grid; gap: 10px; }
.zone-bar-row { display: grid; gap: 6px; }
.zone-bar-info { display: flex; gap: 8px; align-items: center; font-size: 0.92rem; }
.zone-bar-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 999px;
  background: rgba(91, 67, 54, 0.1);
  font-size: 0.75rem;
  font-weight: 700;
}
.zone-bar-count { margin-left: auto; color: #7f6555; font-size: 0.85rem; }
.zone-bar-track {
  height: 10px;
  border-radius: 999px;
  background: rgba(91, 67, 54, 0.08);
  overflow: hidden;
}
.zone-bar-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--city-accent), color-mix(in srgb, var(--city-accent) 70%, #a07060 30%));
}

.zone-conclusion,
.mood-conclusion,
.type-conclusion,
.rating-conclusion,
.weekday-conclusion {
  margin-top: 14px;
  padding: 12px 16px;
  border-radius: 16px;
  background: rgba(196, 111, 67, 0.08);
  border: 1px dashed rgba(196, 111, 67, 0.2);
}
.zone-conclusion p,
.mood-conclusion p,
.type-conclusion p,
.rating-conclusion p,
.weekday-conclusion p {
  margin: 0;
  font-size: 0.95rem;
  line-height: 1.6;
  color: #6b4e42;
}

.mood-cloud {
  margin-top: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: baseline;
}
.mood-tag {
  padding: 6px 14px;
  border-radius: 999px;
  background: rgba(196, 111, 67, 0.12);
  color: var(--city-ink);
  font-weight: 600;
}

.type-grid {
  margin-top: 14px;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 10px;
}
.type-card {
  border-radius: 16px;
  padding: 14px;
  text-align: center;
  background: rgba(91, 67, 54, 0.06);
  display: grid;
  gap: 4px;
}
.type-emoji { font-size: 28px; }
.type-card strong { font-size: 0.9rem; }
.type-card span { font-size: 0.8rem; color: #7f6555; }

.rating-bars { margin-top: 14px; display: grid; gap: 8px; }
.rating-row { display: flex; gap: 10px; align-items: center; }
.rating-stars { width: 70px; font-size: 0.85rem; color: #b76544; }
.rating-track {
  flex: 1;
  height: 8px;
  border-radius: 999px;
  background: rgba(91, 67, 54, 0.08);
  overflow: hidden;
}
.rating-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--city-accent), #d4a060);
}
.rating-count { width: 24px; text-align: right; font-size: 0.85rem; color: #7f6555; }

.tag-heat-map {
  margin-top: 14px;
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: baseline;
}
.heat-tag {
  padding: 4px 10px;
  border-radius: 999px;
  background: rgba(91, 67, 54, 0.06);
}
.heat-tag small { margin-left: 4px; font-size: 0.7em; color: #7f6555; }

.weekday-bars { margin-top: 14px; display: grid; gap: 6px; }
.weekday-row { display: flex; gap: 10px; align-items: center; }
.weekday-label { width: 36px; font-size: 0.85rem; font-weight: 600; }
.weekday-track {
  flex: 1;
  height: 8px;
  border-radius: 999px;
  background: rgba(91, 67, 54, 0.08);
  overflow: hidden;
}
.weekday-fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, color-mix(in srgb, var(--city-accent) 70%, #a07060 30%), var(--city-accent));
}
.weekday-count { width: 24px; text-align: right; font-size: 0.85rem; color: #7f6555; }

.insight-export-panel {
  margin-top: 16px;
  border-radius: 26px;
  padding: 20px;
  background: rgba(255, 251, 245, 0.9);
  box-shadow: 0 14px 30px rgba(40, 28, 20, 0.08);
}
.export-desc {
  margin: 10px 0 14px;
  color: #7f6555;
  font-size: 0.95rem;
}
.export-actions { display: flex; gap: 10px; flex-wrap: wrap; }
.export-actions button {
  border: none;
  cursor: pointer;
  border-radius: 999px;
  padding: 10px 16px;
  font-weight: 600;
  color: #fff8f1;
  background: linear-gradient(135deg, var(--city-accent), color-mix(in srgb, var(--city-accent) 60%, #7a5440 40%));
}
.export-actions .ghost-btn {
  color: var(--city-ink);
  background: rgba(255, 255, 255, 0.75);
  border: 1px solid rgba(93, 67, 55, 0.2);
}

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
  .insight-top-stats { grid-template-columns: repeat(3, 1fr); }
  .insight-header { flex-direction: column; }
}
@media (max-width: 600px) {
  .insight-top-stats { grid-template-columns: repeat(2, 1fr); }
  .type-grid { grid-template-columns: repeat(3, 1fr); }
}
</style>
