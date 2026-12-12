<template>
  <section class="history-page" data-testid="drive-history-tab">
    <header class="history-header">
      <div>
        <h1>Exam History</h1>
        <p>Review your past exam attempts and analyze your performance.</p>
      </div>
      <div class="header-actions">
        <button class="ghost" type="button" @click="navigateToTab('home')">Back to Home</button>
        <button class="ghost" type="button" @click="navigateToTab('exam')">Back to Exam</button>
      </div>
    </header>

    <section class="history-layout">
      <article class="list-column">
        <div class="list-summary">
          <span>Total Exams: {{ store.examHistorySorted.length }}</span>
          <span v-if="averageScore > 0">Average Score: {{ averageScore.toFixed(1) }}%</span>
        </div>

        <p v-if="store.examHistorySorted.length === 0" class="empty-note">
          No exam history yet. Complete a mock exam to see your history.
        </p>

        <div v-else class="history-table">
          <div class="table-head">
            <span>Date</span>
            <span>Score</span>
            <span>Result</span>
            <span>Details</span>
          </div>
          <div
            v-for="(exam, index) in store.examHistorySorted"
            :key="exam.id"
            class="table-row"
            :class="{ selected: selectedExamIndex === index, passed: exam.pass, failed: !exam.pass }"
            @click="selectExam(index)"
          >
            <span>{{ exam.date }}</span>
            <span class="score">{{ exam.score }}%</span>
            <span>{{ exam.pass ? 'Passed' : 'Failed' }}</span>
            <span class="detail-link">View {{ exam.wrongDetails.length }} wrong</span>
          </div>
        </div>
      </article>

      <aside class="detail-column">
        <div v-if="!selectedExam">
          <h2>Exam Detail</h2>
          <p class="empty-detail">Select an exam from the list to view its detailed breakdown.</p>
        </div>

        <div v-else class="detail-content">
          <div class="detail-header">
            <h2>Exam on {{ selectedExam.date }}</h2>
            <div class="score-badge" :class="{ passed: selectedExam.pass, failed: !selectedExam.pass }">
              {{ selectedExam.score }}%
            </div>
          </div>

          <div class="detail-stats">
            <div class="stat-item">
              <small>Total Questions</small>
              <strong>{{ selectedExam.total }}</strong>
            </div>
            <div class="stat-item correct">
              <small>Correct</small>
              <strong>{{ selectedExam.correctCount }}</strong>
            </div>
            <div class="stat-item wrong">
              <small>Wrong</small>
              <strong>{{ selectedExam.wrongCount }}</strong>
            </div>
            <div class="stat-item">
              <small>Result</small>
              <strong :class="{ pass: selectedExam.pass, fail: !selectedExam.pass }">
                {{ selectedExam.pass ? 'Passed' : 'Failed' }}
              </strong>
            </div>
          </div>

          <div v-if="selectedExam.categoryBreakdown" class="category-breakdown">
            <h3>Category Breakdown</h3>
            <div class="category-list">
              <div v-for="(stats, cat) in selectedExam.categoryBreakdown" :key="cat" class="category-item">
                <span class="cat-name">{{ cat }}</span>
                <div class="cat-bar-wrap">
                  <div class="cat-bar">
                    <i class="correct-part" :style="{ width: stats.total > 0 ? `${(stats.correct / stats.total) * 100}%` : '0%' }" />
                  </div>
                  <span class="cat-ratio">{{ stats.correct }}/{{ stats.total }}</span>
                </div>
              </div>
            </div>
          </div>

          <div v-if="selectedExam.wrongDetails && selectedExam.wrongDetails.length > 0" class="wrong-section">
            <h3>Wrong Answers ({{ selectedExam.wrongDetails.length }})</h3>
            <div class="wrong-list">
              <div v-for="(item, idx) in selectedExam.wrongDetails" :key="item.questionId" class="wrong-item">
                <div class="wrong-meta">
                  <span class="wrong-index">{{ idx + 1 }}</span>
                  <span class="category-tag">{{ item.category }}</span>
                </div>
                <p class="wrong-stem">{{ item.stem }}</p>
                <div class="wrong-answer-info">
                  <span class="user-answer wrong-label">Your answer: {{ item.selectedKey }}</span>
                  <span class="correct-answer correct-label">Correct: {{ item.correctKey }}</span>
                </div>
                <div class="options-list">
                  <div
                    v-for="opt in item.options"
                    :key="opt.key"
                    class="option-item"
                    :class="{
                      'is-correct': opt.key === item.correctKey,
                      'is-wrong': opt.key === item.selectedKey && opt.key !== item.correctKey
                    }"
                  >
                    <span class="opt-key">{{ opt.key }}</span>
                    <span class="opt-text">{{ opt.text }}</span>
                  </div>
                </div>
                <p class="explanation">{{ item.explanation }}</p>
              </div>
            </div>
          </div>
          <div v-else class="no-wrong">
            <p>Perfect score! No wrong answers.</p>
          </div>
        </div>
      </aside>
    </section>



    <transition name="toast-fade">
      <aside v-if="toastText" class="toast">{{ toastText }}</aside>
    </transition>
  </section>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import { useDrivingQuizUi } from '@/apps/driving-quiz/composables/useDrivingQuizUi'

  const {
    store,
    toastText,
    navigateToTab,
  } = useDrivingQuizUi()

  const selectedExamIndex = ref(-1)

  const selectedExam = computed(() => {
    if (selectedExamIndex.value < 0 || selectedExamIndex.value >= store.examHistorySorted.length) {
      return null
    }
    return store.examHistorySorted[selectedExamIndex.value]
  })

  const averageScore = computed(() => {
    const history = store.examHistorySorted
    if (history.length === 0) return 0
    const sum = history.reduce((acc, exam) => acc + exam.score, 0)
    return sum / history.length
  })

  function selectExam (index) {
    selectedExamIndex.value = index
    const exam = store.examHistorySorted[index]
    if (exam) store.viewExamBreakdown(exam.id)
  }

  onMounted(() => store.navigateToExamHistory())
</script>

<style scoped>
.history-page {
  min-height: 100%;
  padding: 16px;
  background: linear-gradient(180deg, #f7f9fd 0%, #f6f8fc 100%);
  color: #17273f;
}



.history-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.history-header h1 {
  margin: 0;
}

.history-header p {
  margin: 6px 0 0;
  color: #5e748f;
}

.header-actions {
  display: flex;
  gap: 8px;
}

.history-layout {
  margin-top: 12px;
  display: grid;
  grid-template-columns: 1.2fr 1fr;
  gap: 12px;
}

.list-column,
.detail-column {
  border: 1px solid #d9e0ef;
  border-radius: 14px;
  background: #ffffff;
  padding: 12px;
}

.list-summary {
  display: flex;
  gap: 16px;
  align-items: center;
  color: #5e748f;
  font-size: 0.9rem;
  margin-bottom: 10px;
}

.empty-note {
  margin-top: 10px;
  border: 1px dashed #d7b3b3;
  border-radius: 10px;
  background: #fff6f6;
  padding: 10px;
  color: #735e6f;
}

.history-table {
  border: 1px solid #e1e6f1;
  border-radius: 12px;
  overflow: hidden;
}

.table-head,
.table-row {
  display: grid;
  grid-template-columns: 140px 70px 80px 1fr;
  gap: 8px;
  align-items: center;
  padding: 9px 10px;
}

.table-head {
  background: #f3f7fd;
  font-size: 0.84rem;
  color: #5e748f;
}

.table-row {
  border-top: 1px solid #edf1f7;
  font-size: 0.9rem;
  cursor: pointer;
  transition: background 0.15s ease;
}

.table-row:hover {
  background: #f5f7fb;
}

.table-row.selected {
  background: #e8f0ff;
  border-left: 3px solid #156dd8;
}

.table-row.passed {
  border-left: 3px solid #1e7a50;
}

.table-row.failed {
  border-left: 3px solid #c02020;
}

.score {
  font-weight: 700;
  color: #156dd8;
}

.detail-link {
  color: #5e8ab8;
  font-size: 0.85rem;
}

.detail-column h2 {
  margin: 0 0 8px;
  font-size: 1.1rem;
}

.empty-detail {
  color: #5e748f;
  font-size: 0.9rem;
}

.detail-content {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.detail-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.detail-header h2 {
  margin: 0;
  font-size: 1rem;
}

.score-badge {
  font-size: 1.3rem;
  font-weight: 700;
  padding: 4px 12px;
  border-radius: 8px;
}

.score-badge.passed {
  background: #d4edda;
  color: #1e7a50;
}

.score-badge.failed {
  background: #f8d7da;
  color: #c02020;
}

.detail-stats {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 8px;
}

.stat-item {
  border: 1px solid #e1e6f1;
  border-radius: 8px;
  padding: 8px;
  text-align: center;
}

.stat-item small {
  display: block;
  color: #5e748f;
  font-size: 0.78rem;
}

.stat-item strong {
  display: block;
  margin-top: 4px;
  font-size: 1.1rem;
  color: #17273f;
}

.stat-item.correct strong {
  color: #1e7a50;
}

.stat-item.wrong strong {
  color: #c02020;
}

.stat-item .pass {
  color: #1e7a50;
}

.stat-item .fail {
  color: #c02020;
}

.category-breakdown h3,
.wrong-section h3 {
  margin: 0 0 8px;
  font-size: 0.95rem;
  color: #5e748f;
}

.category-list {
  display: grid;
  gap: 6px;
}

.category-item {
  display: flex;
  align-items: center;
  gap: 8px;
}

.cat-name {
  width: 120px;
  font-size: 0.85rem;
  color: #5e748f;
  flex-shrink: 0;
}

.cat-bar-wrap {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 6px;
}

.cat-bar {
  flex: 1;
  height: 6px;
  background: #e7ecf5;
  border-radius: 999px;
  overflow: hidden;
}

.correct-part {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #59bbff, #156dd8);
  border-radius: 999px;
  transition: width 0.3s ease;
}

.cat-ratio {
  font-size: 0.78rem;
  color: #5e748f;
  width: 40px;
  text-align: right;
}

.wrong-section {
  margin-top: 4px;
}

.wrong-list {
  display: grid;
  gap: 10px;
  max-height: 400px;
  overflow-y: auto;
}

.wrong-item {
  border: 1px solid #ecd8d8;
  border-radius: 10px;
  background: #fff6f6;
  padding: 10px;
}

.wrong-meta {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 6px;
}

.wrong-index {
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: #c02020;
  color: #fff;
  font-size: 0.75rem;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}

.category-tag {
  font-size: 0.78rem;
  font-weight: 600;
  color: #5e748f;
  background: #e8eef5;
  padding: 2px 8px;
  border-radius: 999px;
}

.wrong-stem {
  margin: 0 0 8px;
  font-size: 0.92rem;
  color: #17273f;
  line-height: 1.4;
}

.wrong-answer-info {
  display: flex;
  gap: 12px;
  margin-bottom: 8px;
  font-size: 0.85rem;
}

.user-answer {
  font-weight: 600;
}

.wrong-label {
  color: #c02020;
}

.correct-label {
  color: #1e7a50;
}

.options-list {
  display: grid;
  gap: 4px;
  margin-bottom: 8px;
}

.option-item {
  display: flex;
  gap: 8px;
  padding: 6px 8px;
  border-radius: 6px;
  font-size: 0.85rem;
  background: #fff;
}

.option-item.is-correct {
  background: #d4edda;
  border: 1px solid #a3d4b5;
}

.option-item.is-wrong {
  background: #f8d7da;
  border: 1px solid #f0b4b4;
}

.opt-key {
  font-weight: 700;
  min-width: 20px;
}

.opt-text {
  color: #17273f;
}

.explanation {
  margin: 0;
  font-size: 0.82rem;
  color: #5e748f;
  font-style: italic;
}

.no-wrong {
  text-align: center;
  padding: 20px;
  color: #1e7a50;
  font-size: 0.95rem;
}

.toast {
  position: fixed;
  right: 20px;
  bottom: 18px;
  background: #1f3b5d;
  color: #ffffff;
  border-radius: 10px;
  padding: 10px 14px;
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.18s ease, transform 0.18s ease;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateY(6px);
}

@media (max-width: 980px) {
  .history-layout {
    grid-template-columns: 1fr;
  }

  .table-head,
  .table-row {
    grid-template-columns: 100px 60px 70px 1fr;
  }

  .detail-stats {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
