<template>
  <section class="stats-page">
    <header class="stats-header">
      <button class="icon-btn" type="button" @click="goProjects">
        <svg
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2.5"
          viewBox="0 0 24 24"
        >
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>
      <div class="header-center">
        <h1>Training Statistics</h1>
        <p class="subline">View overall performance based on daily training volume and completion rate</p>
      </div>
      <button class="icon-btn" type="button" @click="goHistory">
        <svg
          fill="none"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="2"
          viewBox="0 0 24 24"
        >
          <circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" />
        </svg>
      </button>
    </header>

    <section class="stats-grid">
      <article class="stats-card">
        <div class="stat-icon">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M12 2v20M2 12h20" />
          </svg>
        </div>
        <p>Total Volume</p>
        <strong>{{ Math.round(store.totalVolume).toLocaleString() }}</strong>
        <small>kg total weight</small>
      </article>
      <article class="stats-card">
        <div class="stat-icon active">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </div>
        <p>Completed Today</p>
        <strong>{{ store.totalTodaySets }}</strong>
        <small>sets</small>
      </article>
      <article class="stats-card">
        <div class="stat-icon volume">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
          </svg>
        </div>
        <p>Completion Rate</p>
        <strong>{{ store.completionRate }}%</strong>
        <small>daily plan completed</small>
      </article>
      <article class="stats-card">
        <div class="stat-icon pr">
          <svg fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
            <path d="M8 2l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" />
          </svg>
        </div>
        <p>Personal Best (PR)</p>
        <strong>{{ store.topPersonalBest }}</strong>
        <small>kg</small>
      </article>
    </section>

    <section class="list-card">
      <h2>Project Details</h2>
      <ul>
        <li v-for="workout in store.workouts" :key="workout.id">
          <div class="project-info">
            <strong>{{ workout.name }}</strong>
            <span>{{ workout.todaySets }}/{{ workout.targetSets }} sets, PR {{ workout.personalBest }} kg</span>
          </div>
          <button class="ghost-btn" type="button" @click="goProject(workout.id)">
            <svg
              fill="none"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="2"
              viewBox="0 0 20 20"
            >
              <path d="M8 4l4 4-4 4M13 8H4" />
            </svg>
            View
          </button>
        </li>
      </ul>
    </section>
    <IronforgeBottomNav />
  </section>
</template>

<script setup>
  import { onMounted } from 'vue'
  import { useRouter } from 'vue-router'
  import IronforgeBottomNav from '@/apps/ironforge/components/IronforgeBottomNav.vue'
  import { useIronforgeStore } from '@/apps/ironforge/stores/ironforge'

  const router = useRouter()
  const store = useIronforgeStore()

  onMounted(async () => {
    await store.bootstrap()
    store.markStatsViewed()
  })

  function goProjects () {
    router.push('/apps/ironforge')
  }

  function goHistory () {
    router.push('/apps/ironforge/history')
  }

  function goProject (id) {
    router.push(`/apps/ironforge/project/${id}`)
  }
</script>

<style scoped>
.stats-page {
  --bg: #080c14;
  --bg-card: #0d1520;
  --ink: #f0f4ff;
  --ink-secondary: #c8d4e8;
  --line: rgba(61, 123, 191, 0.1);
  --brand-ember: #c94000;
  --brand-flame: #e85a1b;
  --brand-glow: #ffb380;
  --brand-spark: #ff7a3d;
  --accent: var(--brand-flame);
  --accent-light: #1a1208;
  --forge-glow: rgba(232, 90, 27, 0.25);
  --text-secondary: #8a9bbf;
  --text-muted: #5a6a8a;
  --text-on-dark: #f0f4ff;
  --font-numeric: 'SF Mono', 'Roboto Mono', 'Consolas', monospace;
  --radius-sm: 8px;
  --radius-md: 12px;
  --radius-lg: 16px;
  --radius-xl: 20px;
  --shadow-card: 0 4px 20px rgba(0, 0, 0, 0.5), 0 2px 8px rgba(61, 123, 191, 0.06);
  --shadow-card-hover: 0 8px 32px rgba(0, 0, 0, 0.6), 0 4px 16px rgba(232, 90, 27, 0.15);
  --shadow-btn: 0 4px 16px rgba(232, 90, 27, 0.4);
  min-height: calc(100vh - 24px);
  padding: 18px;
  padding-bottom: 80px;
  color: var(--ink);
  background: var(--bg);
  background-image:
    radial-gradient(ellipse at 20% 0%, rgba(61, 123, 191, 0.08) 0%, transparent 50%),
    radial-gradient(ellipse at 80% 100%, rgba(232, 90, 27, 0.06) 0%, transparent 50%);
  font-family: 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

.stats-header {
  background: linear-gradient(160deg, #0a0f1a 0%, #0d1520 40%, #0a1018 100%);
  border: 1px solid rgba(61, 123, 191, 0.3);
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.7), 0 2px 12px rgba(61, 123, 191, 0.1);
  padding: 14px 18px;
  display: grid;
  grid-template-columns: auto 1fr auto;
  align-items: center;
  gap: 12px;
  border-radius: var(--radius-xl);
  position: relative;
  overflow: hidden;
}

.stats-header::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-steel), var(--brand-flame), var(--brand-glow), var(--brand-flame), var(--brand-steel));
  background-size: 200% 100%;
  animation: shimmer 2.5s ease-in-out infinite;
}

@keyframes shimmer {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.icon-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: var(--radius-md);
  background: rgba(255, 255, 255, 0.06);
  border: 1px solid rgba(232, 124, 58, 0.25);
  color: rgba(247, 233, 191, 0.8);
  cursor: pointer;
  transition: all 0.2s ease;
  flex-shrink: 0;
  position: relative;
  z-index: 1;
}

.icon-btn:hover {
  background: rgba(232, 124, 58, 0.15);
  border-color: rgba(232, 124, 58, 0.4);
  color: #ffd493;
  transform: scale(1.05);
}

.icon-btn:focus-visible {
  outline: none;
  background: rgba(232, 124, 58, 0.2);
  border-color: var(--brand-glow);
  color: var(--brand-glow);
  box-shadow: 0 0 0 3px rgba(255, 212, 147, 0.2);
  transform: scale(1.05);
}

.icon-btn svg {
  width: 22px;
  height: 22px;
}

.header-center {
  display: grid;
  justify-items: center;
  gap: 4px;
  position: relative;
  z-index: 1;
}

h1 {
  margin: 0;
  font-size: clamp(20px, 3.5vw, 28px);
  font-weight: 800;
  background: linear-gradient(135deg, #ffd493 0%, #ffffff 40%, #ffd493 100%);
  background-size: 200% 100%;
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  animation: textShine 4s ease-in-out infinite;
}

@keyframes textShine {
  0%, 100% { background-position: 0% 50%; }
  50% { background-position: 100% 50%; }
}

.subline {
  margin: 0;
  font-size: 11px;
  letter-spacing: 0.04em;
  color: var(--text-secondary);
}

.stats-grid {
  margin-top: 18px;
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
}

.stats-card {
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 18px 14px;
  display: grid;
  gap: 6px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  position: relative;
  overflow: hidden;
  transition: transform 0.2s ease, box-shadow 0.2s ease;
}

/* Metallic left edge accent */
.stats-card::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, var(--brand-ember), var(--brand-spark), var(--brand-glow));
}

/* Subtle metallic right edge highlight */
.stats-card::after {
  content: '';
  position: absolute;
  top: 8px;
  right: 0;
  bottom: 8px;
  width: 2px;
  background: linear-gradient(180deg, transparent 0%, rgba(255, 212, 147, 0.15) 50%, transparent 100%);
  opacity: 0;
  transition: opacity 0.25s ease;
}

.stats-card:hover::after {
  opacity: 1;
}

.stats-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-card-hover);
}

.stats-card::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(135deg, rgba(255, 212, 147, 0.05) 0%, transparent 50%, rgba(232, 104, 48, 0.03) 100%);
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.stats-card:hover::after {
  opacity: 1;
}

.stat-icon {
  width: 48px;
  height: 48px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(145deg, rgba(232, 124, 58, 0.25) 0%, rgba(184, 48, 0, 0.15) 100%);
  color: var(--brand-flame);
  margin-bottom: 6px;
}

.stat-icon.active {
  background: linear-gradient(145deg, rgba(74, 140, 106, 0.25) 0%, rgba(53, 95, 73, 0.15) 100%);
  color: #4a8c6a;
}

.stat-icon.volume {
  background: linear-gradient(145deg, rgba(232, 104, 48, 0.2) 0%, rgba(184, 48, 0, 0.1) 100%);
  color: var(--brand-glow);
}

.stat-icon.pr {
  background: linear-gradient(145deg, rgba(255, 212, 147, 0.15) 0%, rgba(232, 104, 48, 0.08) 100%);
  color: var(--brand-glow);
}

.stat-icon svg {
  width: 24px;
  height: 24px;
}

.stats-card p {
  margin: 0;
  font-size: 10px;
  letter-spacing: 0.1em;
  color: var(--text-muted);
  text-transform: uppercase;
}

.stats-card strong {
  font-size: clamp(22px, 3.5vw, 32px);
  font-weight: 800;
  color: var(--brand-glow);
  font-family: var(--font-numeric);
  line-height: 1;
  letter-spacing: -0.02em;
  text-shadow: 0 0 16px rgba(255, 212, 147, 0.3);
}

.stats-card small {
  font-size: 11px;
  color: var(--text-muted);
}

.list-card {
  margin-top: 18px;
  background: linear-gradient(145deg, #0d1520 0%, #080c14 100%);
  box-shadow: var(--shadow-card);
  padding: 18px;
  border-radius: var(--radius-lg);
  border: 1px solid rgba(61, 123, 191, 0.15);
  transition: box-shadow 0.2s ease;
}

.list-card:hover {
  box-shadow: var(--shadow-card-hover);
}

.list-card::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(135deg, rgba(255, 212, 147, 0.03) 0%, transparent 50%, rgba(232, 104, 48, 0.02) 100%);
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.list-card:hover::after {
  opacity: 1;
}

.list-card h2 {
  margin: 0;
  font-size: 18px;
  font-weight: 700;
  color: var(--ink);
}

.list-card ul {
  margin: 12px 0 0;
  padding: 0;
  list-style: none;
  display: grid;
  gap: 10px;
}

.list-card li {
  border: 1px solid rgba(232, 124, 48, 0.12);
  background: linear-gradient(135deg, rgba(42, 26, 10, 0.6) 0%, rgba(26, 18, 8, 0.6) 100%);
  padding: 14px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
  font-size: 13px;
  border-radius: var(--radius-md);
  transition: transform 0.15s ease;
}

.list-card li:hover {
  transform: translateX(4px);
}

.project-info {
  display: flex;
  flex-direction: column;
  gap: 4px;
  flex: 1;
}

.project-info strong {
  color: var(--brand-glow);
  font-family: var(--font-numeric);
  font-weight: 700;
}

.project-info span {
  color: var(--text-secondary);
  font-size: 12px;
}

.ghost-btn {
  background: rgba(255, 255, 255, 0.05);
  color: var(--brand-spark);
  border: 1.5px solid rgba(232, 124, 58, 0.3);
  font-family: inherit;
  cursor: pointer;
  padding: 8px 14px;
  border-radius: var(--radius-md);
  transition: all 0.25s ease;
  min-height: 40px;
  font-size: 13px;
  font-weight: 600;
  display: flex;
  align-items: center;
  gap: 6px;
  box-shadow: none;
  flex-shrink: 0;
}

.ghost-btn:hover {
  background: rgba(232, 124, 58, 0.12);
  color: var(--brand-glow);
  border-color: rgba(232, 124, 58, 0.5);
  transform: translateY(-1px);
  box-shadow: 0 4px 16px rgba(232, 104, 48, 0.15);
}

.ghost-btn:focus-visible {
  outline: none;
  background: rgba(232, 124, 58, 0.2);
  border-color: var(--brand-glow);
  color: var(--brand-glow);
  box-shadow: 0 0 0 3px rgba(255, 212, 147, 0.2), 0 4px 16px rgba(232, 104, 48, 0.2);
  transform: translateY(-1px);
}

.ghost-btn svg {
  width: 16px;
  height: 16px;
}

@media (max-width: 980px) {
  .stats-header {
    grid-template-columns: 1fr;
    padding: 16px 18px;
  }

  .header-center {
    justify-items: flex-start;
  }

  .stats-grid {
    grid-template-columns: repeat(2, 1fr);
  }

  .list-card li {
    flex-direction: column;
    align-items: flex-start;
  }

  .ghost-btn {
    width: 100%;
    justify-content: center;
  }
}

/* ===== Disabled Button States ===== */
.ghost-btn:disabled {
  opacity: 0.45;
  cursor: not-allowed;
  pointer-events: none;
  transform: none !important;
  box-shadow: none !important;
  background: rgba(255, 255, 255, 0.02);
  color: rgba(201, 122, 62, 0.45);
  border-color: rgba(232, 124, 58, 0.2);
}

/* ===== Skeleton Loading Animation ===== */
@keyframes skeletonShimmer {
  0% { background-position: -200% 0; }
  100% { background-position: 200% 0; }
}

.skeleton {
  background: linear-gradient(
    90deg,
    rgba(26, 18, 8, 0.6) 0%,
    rgba(42, 26, 10, 0.8) 25%,
    rgba(61, 38, 15, 0.6) 50%,
    rgba(42, 26, 10, 0.8) 75%,
    rgba(26, 18, 8, 0.6) 100%
  );
  background-size: 200% 100%;
  animation: skeletonShimmer 1.8s ease-in-out infinite;
  border-radius: var(--radius-sm);
}

.skeleton-card {
  background: linear-gradient(145deg, #1a1208 0%, #0d0905 100%);
  box-shadow: var(--shadow-card);
  padding: 18px 14px;
  border-radius: var(--radius-lg);
  border: 1px solid var(--line);
}

.skeleton-line {
  height: 14px;
  margin-bottom: 12px;
  border-radius: 6px;
}

.skeleton-line.short { width: 40%; }
.skeleton-line.medium { width: 65%; }
.skeleton-line.long { width: 85%; }
.skeleton-line.full { width: 100%; }
</style>
