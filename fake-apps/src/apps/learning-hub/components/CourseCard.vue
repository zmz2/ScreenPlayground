<template>
  <article class="course-card" :data-testid="`learning-course-card-${course.id}`">
    <header class="course-card__header">
      <div>
        <p class="course-card__eyebrow">{{ course.category }} · {{ course.level }} · {{ course.path }}</p>
        <h3 class="course-card__title">{{ course.title }}</h3>
        <p class="course-card__subtitle">{{ course.subtitle }}</p>
      </div>
      <button
        class="course-card__cta"
        :data-testid="`learning-open-course-${course.id}`"
        type="button"
        @click="$emit('select', course.id)"
      >
        Continue Learning
      </button>
    </header>

    <div class="course-card__stats">
      <div>
        <span>Progress</span>
        <strong>{{ course.progress }}%</strong>
      </div>
      <div>
        <span>Mastery</span>
        <strong>{{ course.mastery }}%</strong>
      </div>
      <div>
        <span>To Review</span>
        <strong>{{ course.reviewBacklog }}</strong>
      </div>
      <div>
        <span>Duration</span>
        <strong>{{ course.estimatedMinutes }} min</strong>
      </div>
    </div>

    <div class="course-card__bar">
      <span class="course-card__bar-fill" :style="{ width: `${course.progress}%` }" />
    </div>

    <footer class="course-card__footer">
      <span class="course-card__checkpoint">Next Checkpoint: {{ course.checkpoint }}</span>
      <span class="course-card__due">{{ course.dueLabel }}</span>
    </footer>
  </article>
</template>

<script setup>
  defineProps({
    course: {
      type: Object,
      required: true,
    },
  })

  defineEmits(['select'])
</script>

<style scoped>
.course-card {
  display: grid;
  gap: 14px;
  padding: 18px;
  border-radius: 24px;
  background:
    linear-gradient(140deg, rgba(255, 245, 230, 0.96), rgba(236, 248, 245, 0.96));
  border: 1px solid rgba(20, 64, 48, 0.12);
  box-shadow: 0 18px 38px rgba(24, 54, 43, 0.08);
}

.course-card__header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 14px;
}

.course-card__eyebrow {
  margin: 0 0 6px;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(24, 54, 43, 0.62);
}

.course-card__title {
  margin: 0;
  font-size: 22px;
  line-height: 1.15;
  color: #17352d;
}

.course-card__subtitle {
  margin: 8px 0 0;
  color: rgba(23, 53, 45, 0.74);
}

.course-card__cta {
  border: none;
  border-radius: 999px;
  padding: 10px 14px;
  background: #193f34;
  color: #fff8ef;
  font-weight: 700;
  cursor: pointer;
}

.course-card__stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 10px;
}

.course-card__stats div {
  padding: 10px 12px;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.62);
  border: 1px solid rgba(20, 64, 48, 0.08);
}

.course-card__stats span {
  display: block;
  font-size: 12px;
  color: rgba(23, 53, 45, 0.62);
}

.course-card__stats strong {
  display: block;
  margin-top: 4px;
  color: #17352d;
  font-size: 16px;
}

.course-card__bar {
  position: relative;
  overflow: hidden;
  height: 10px;
  border-radius: 999px;
  background: rgba(23, 53, 45, 0.12);
}

.course-card__bar-fill {
  display: block;
  height: 100%;
  border-radius: inherit;
  background: linear-gradient(90deg, #f18f3b, #2f8f72);
}

.course-card__footer {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  color: rgba(23, 53, 45, 0.74);
  font-size: 13px;
}

.course-card__checkpoint {
  font-weight: 600;
}

@media (max-width: 900px) {
  .course-card__header,
  .course-card__footer {
    flex-direction: column;
  }

  .course-card__stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}
</style>
