<template>
  <section class="module-list">
    <header class="module-list__header">
      <div>
        <p class="module-list__eyebrow">Course Roadmap</p>
        <h3>See review and challenge updates immediately after completing modules</h3>
      </div>
      <span class="module-list__meta">{{ modules.length }} modules</span>
    </header>

    <article
      v-for="module in modules"
      :key="module.id"
      class="module-card"
      :data-testid="`learning-module-card-${module.id}`"
    >
      <div class="module-card__index">{{ module.id.split('-').pop() }}</div>
      <div class="module-card__main">
        <div class="module-card__topline">
          <h4>{{ module.title }}</h4>
          <span class="module-card__status" :data-status="module.status">{{ statusLabel(module.status) }}</span>
        </div>
        <p>{{ module.noteHint }}</p>
        <div class="module-card__chips">
          <span>{{ module.duration }} min</span>
          <span>Mastery {{ module.mastery }}%</span>
          <span>{{ module.quizFocus }}</span>
        </div>
      </div>
      <div class="module-card__actions">
        <button
          class="module-card__btn module-card__btn--primary"
          :data-testid="`learning-complete-module-${module.id}`"
          :disabled="module.status === 'done'"
          type="button"
          @click="$emit('complete', module.id)"
        >
          {{ module.status === 'done' ? 'Completed' : 'Complete Module' }}
        </button>
        <button
          class="module-card__btn"
          :data-testid="`learning-bookmark-module-${module.id}`"
          type="button"
          @click="$emit('bookmark', module.id)"
        >
          {{ module.bookmarked ? 'Bookmarked' : 'Bookmark' }}
        </button>
      </div>
    </article>
  </section>
</template>

<script setup>
  defineProps({
    modules: {
      type: Array,
      default: () => [],
    },
  })

  defineEmits(['complete', 'bookmark'])

  function statusLabel (status = '') {
    if (status === 'done') return 'Completed'
    if (status === 'in_progress') return 'In Progress'
    return 'Not Started'
  }
</script>

<style scoped>
.module-list {
  display: grid;
  gap: 16px;
}

.module-list__header {
  display: flex;
  justify-content: space-between;
  align-items: end;
  gap: 12px;
}

.module-list__eyebrow {
  margin: 0 0 6px;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(23, 53, 45, 0.6);
}

.module-list__header h3 {
  margin: 0;
  font-size: 26px;
  line-height: 1.15;
  color: #17352d;
}

.module-list__meta {
  font-size: 13px;
  color: rgba(23, 53, 45, 0.7);
}

.module-card {
  display: grid;
  grid-template-columns: 64px minmax(0, 1fr) auto;
  gap: 16px;
  padding: 18px;
  border-radius: 24px;
  background: rgba(255, 250, 240, 0.92);
  border: 1px solid rgba(20, 64, 48, 0.08);
  box-shadow: 0 12px 26px rgba(20, 64, 48, 0.06);
}

.module-card__index {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  border-radius: 22px;
  background: linear-gradient(140deg, #193f34, #2f8f72);
  color: #fff8ef;
  font-weight: 800;
  font-size: 22px;
}

.module-card__topline {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: center;
}

.module-card__topline h4 {
  margin: 0;
  font-size: 20px;
  color: #17352d;
}

.module-card__main p {
  margin: 8px 0 0;
  color: rgba(23, 53, 45, 0.76);
}

.module-card__status {
  border-radius: 999px;
  padding: 6px 10px;
  background: rgba(24, 63, 52, 0.08);
  color: #17352d;
  font-size: 12px;
  font-weight: 700;
}

.module-card__status[data-status='done'] {
  background: rgba(47, 143, 114, 0.14);
}

.module-card__status[data-status='in_progress'] {
  background: rgba(241, 143, 59, 0.18);
}

.module-card__chips {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.module-card__chips span {
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(255, 255, 255, 0.85);
  border: 1px solid rgba(20, 64, 48, 0.08);
  color: rgba(23, 53, 45, 0.72);
  font-size: 12px;
}

.module-card__actions {
  display: grid;
  gap: 10px;
  align-content: start;
}

.module-card__btn {
  border: none;
  border-radius: 999px;
  padding: 10px 14px;
  background: rgba(24, 63, 52, 0.08);
  color: #17352d;
  font-weight: 700;
  cursor: pointer;
}

.module-card__btn--primary {
  background: #193f34;
  color: #fff8ef;
}

.module-card__btn:disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

@media (max-width: 900px) {
  .module-card {
    grid-template-columns: 1fr;
  }

  .module-card__actions {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
