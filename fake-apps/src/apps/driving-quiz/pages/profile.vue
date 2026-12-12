<template>
  <section class="profile-page" data-testid="drive-profile-tab">
    <header class="profile-header">
      <div>
        <h1>Learning Profile</h1>
        <p>View long-term learning trends and adjust settings at your own pace.</p>
      </div>
      <button class="ghost" type="button" @click="navigateToTab('home')">Back to Home</button>
    </header>

    <section class="stats-ribbon">
      <article>
        <small>Total Answered</small>
        <strong>{{ store.stats.answeredTotal }}</strong>
      </article>
      <article>
        <small>Total Correct</small>
        <strong>{{ store.stats.correctTotal }}</strong>
      </article>
      <article>
        <small>Overall Accuracy</small>
        <strong>{{ store.overallAccuracy }}%</strong>
      </article>
      <article>
        <small>Mock Exams</small>
        <strong>{{ store.stats.examCount }}</strong>
      </article>
      <article>
        <small>Learning Streak</small>
        <strong>{{ store.stats.streakDays }} days</strong>
      </article>
    </section>

    <section class="profile-layout">
      <article class="trend-panel">
        <h2>Category Mastery Trends</h2>
        <div class="trend-list">
          <article v-for="item in sortedCategoryAccuracy" :key="item.category" class="trend-item">
            <header>
              <strong>{{ item.category }}</strong>
              <span>{{ item.ratio }}%</span>
            </header>
            <div class="track"><i :style="{ width: `${item.ratio}%` }" /></div>
            <small>{{ item.correct }} / {{ item.answered }} correct</small>
          </article>
        </div>
      </article>

      <article class="settings-panel">
        <h2>Preferences</h2>
        <label class="form-row" for="refresh-policy">
          <span>Question Refresh</span>
          <select id="refresh-policy" v-model="refreshPolicyDraft" @change="saveRefreshPolicy">
            <option value="open">Auto refresh on open</option>
            <option value="manual">Manual refresh only</option>
          </select>
        </label>

        <label class="switch-row">
          <span>Dark Mode</span>
          <input :checked="store.darkMode" type="checkbox" @change="toggleDarkMode">
        </label>

        <div class="quick-links">
          <button class="ghost" type="button" @click="navigateToTab('mistakes')">Go to Mistakes</button>
          <button class="ghost" type="button" @click="navigateToTab('favorites')">Go to Favorites</button>
        </div>

        <button class="danger" type="button" @click="resetAll">Reset All Learning Data</button>

        <div class="activity-note">
          <small>Recent Action</small>
          <p>{{ store.lastActionText }}</p>
        </div>
      </article>
    </section>



    <transition name="toast-fade">
      <aside v-if="toastText" class="toast">{{ toastText }}</aside>
    </transition>
  </section>
</template>

<script setup>
  import { computed } from 'vue'
  import { useDrivingQuizUi } from '@/apps/driving-quiz/composables/useDrivingQuizUi'

  const {
    store,
    toastText,
    refreshPolicyDraft,
    navigateToTab,
    saveRefreshPolicy,
    toggleDarkMode,
    resetAll,
  } = useDrivingQuizUi()

  const sortedCategoryAccuracy = computed(() => {
    return store.categoryAccuracy.toSorted((a, b) => b.ratio - a.ratio)
  })
</script>

<style scoped>
.profile-page {
  min-height: 100%;
  padding: 16px;
  background: linear-gradient(180deg, #f7f9fd 0%, #fffdf9 100%);
  color: #15273f;
}



.profile-header {
  display: flex;
  justify-content: space-between;
  gap: 12px;
  align-items: flex-start;
}

.profile-header h1 {
  margin: 0;
}

.profile-header p {
  margin: 6px 0 0;
  color: #5d7490;
}

.stats-ribbon {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 8px;
}

.stats-ribbon article {
  border: 1px solid #d8e2f1;
  border-radius: 12px;
  background: #ffffff;
  padding: 14px;
  /* Elder: Larger touch target */
  min-height: 70px;
  display: flex;
  flex-direction: column;
  justify-content: center;
}

.stats-ribbon small {
  color: #5d7490;
  font-size: 0.98rem;
}

.stats-ribbon strong {
  display: block;
  margin-top: 8px;
  font-size: 1.3rem;
  color: #156dd8;
}

.profile-layout {
  margin-top: 12px;
  display: grid;
  grid-template-columns: 1.5fr 1fr;
  gap: 12px;
}

.trend-panel,
.settings-panel {
  border: 1px solid #d8e2f1;
  border-radius: 14px;
  background: #ffffff;
  padding: 12px;
}

.trend-panel h2,
.settings-panel h2 {
  margin: 0;
}

.trend-list {
  margin-top: 10px;
  display: grid;
  gap: 8px;
}

.trend-item {
  border: 1px solid #e4e9f4;
  border-radius: 10px;
  padding: 9px 10px;
  background: #fbfcff;
}

.trend-item header {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
}

.trend-item header span {
  color: #156dd8;
  font-weight: 700;
}

.track {
  margin-top: 6px;
  border-radius: 999px;
  height: 8px;
  background: #e7ecf5;
  overflow: hidden;
}

.track i {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, #59bbff, #156dd8);
}

.trend-item small {
  color: #5d7490;
}

.settings-panel {
  display: grid;
  gap: 12px;
  align-content: start;
}

.form-row {
  display: grid;
  gap: 6px;
}

.form-row span {
  color: #4f6781;
  font-size: 0.92rem;
}

.form-row select {
  border: 1px solid #c9d8eb;
  border-radius: 10px;
  padding: 9px 10px;
}

.switch-row {
  display: flex;
  justify-content: space-between;
  gap: 8px;
  align-items: center;
  border: 1px solid #d8e2f1;
  border-radius: 10px;
  background: #f8fbff;
  padding: 10px;
}

.switch-row span {
  color: #4f6781;
}

.quick-links {
  display: flex;
  gap: 8px;
}

.activity-note {
  border: 1px dashed #9eb9d7;
  border-radius: 10px;
  background: #f4f8ff;
  padding: 10px;
}

.activity-note small {
  color: #5d7490;
}

.activity-note p {
  margin: 5px 0 0;
  color: #324b69;
}

button {
  border: 1px solid #d8e2f1;
  border-radius: 10px;
  background: #ffffff;
  padding: 7px 11px;
  cursor: pointer;
}

button.ghost {
  background: transparent;
}

button.danger {
  color: #b42318;
  border-color: #f0b4ac;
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
  .stats-ribbon {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .profile-layout {
    grid-template-columns: 1fr;
  }

  .quick-links {
    flex-direction: column;
  }
}
</style>
