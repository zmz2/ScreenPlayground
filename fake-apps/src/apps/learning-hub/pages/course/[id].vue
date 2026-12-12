<template>
  <v-container class="course-page" data-testid="learning-course-page" fluid>
    <div class="bg-grid" />
    <div class="bg-orb bg-orb--1" />
    <div class="bg-orb bg-orb--2" />

    <v-row align="center" class="mb-4" justify="space-between">
      <div class="page-hero">
        <div class="breadcrumb">
          <button class="breadcrumb-link" @click="router.push('/apps/learning-hub')">Today's Learning</button>
          <svg class="breadcrumb-sep" fill="none" viewBox="0 0 12 12"><path
            d="M4 2l4 4-4 4"
            stroke="currentColor"
            stroke-linecap="round"
            stroke-linejoin="round"
            stroke-width="1.2"
          /></svg>
          <span class="breadcrumb-current">{{ course?.title || 'Loading...' }}</span>
        </div>
        <h1 class="page-title">{{ course?.title || 'Loading...' }}</h1>
        <p class="page-note">{{ course?.subtitle }}</p>
        <div class="page-tags">
          <span class="page-tag page-tag--path" :style="{ background: pathColorBg(course?.path), color: pathColor(course?.path), borderColor: pathColor(course?.path) + '30' }">
            {{ course?.path }}
          </span>
          <span class="page-tag page-tag--level">{{ course?.level || 'Basic' }}</span>
          <span v-if="course?.progress === 100" class="page-tag page-tag--done">
            <svg class="tag-check" fill="none" viewBox="0 0 10 10"><path
              d="M2 5l2 2 4-4"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1.5"
            /></svg>
            Completed
          </span>
        </div>
      </div>
      <div class="d-flex ga-2 nav-btns">
        <v-btn variant="text" @click="router.push('/apps/learning-hub')">Today's Learning</v-btn>
        <v-btn variant="text" @click="router.push('/apps/learning-hub/history')">Learning History</v-btn>
        <v-btn
          class="btn-quiz-entry"
          color="primary"
          data-testid="learning-course-open-quiz"
          :disabled="navigatingToQuiz"
          :loading="navigatingToQuiz"
          variant="flat"
          @click="goQuiz"
        >
          <svg fill="none" style="width:14px;height:14px;margin-right:4px" viewBox="0 0 16 16"><path d="M3 2h10a1 1 0 011 1v10a1 1 0 01-1 1H3a1 1 0 01-1-1V3a1 1 0 011-1z" stroke="currentColor" stroke-width="1.2" /><path d="M5 5h6M5 8h4M5 11h3" stroke="currentColor" stroke-linecap="round" stroke-width="1.2" /></svg>
          Enter Review/Quiz
        </v-btn>
      </div>
    </v-row>

    <!-- Course Progress Banner -->
    <div class="progress-banner" :style="{ '--path-color': pathColor(course?.path) }">
      <div class="progress-banner__left">
        <div class="progress-banner__ring">
          <svg viewBox="0 0 60 60">
            <circle
              class="ring-bg"
              cx="30"
              cy="30"
              fill="none"
              r="26"
              stroke-width="4"
            />
            <circle
              class="ring-fill"
              cx="30"
              cy="30"
              fill="none"
              r="26"
              :stroke-dasharray="`${(course?.progress || 0) * 1.63}, 163`"
              stroke-width="4"
            />
          </svg>
          <span class="ring-text">{{ course?.progress || 0 }}%</span>
        </div>
        <div>
          <p class="progress-banner__label">Course Progress</p>
          <p class="progress-banner__sub">Mastery {{ course?.mastery || 0 }}% · Completed {{ course?.completedModules || 0 }} modules</p>
        </div>
      </div>
      <div class="progress-banner__bar-wrap">
        <div class="progress-banner__bar">
          <div class="progress-banner__fill" :style="{ width: (course?.progress || 0) + '%' }" />
        </div>
        <span class="progress-banner__pct">{{ course?.progress || 0 }}%</span>
      </div>
    </div>

    <v-row class="mt-4" dense>
      <v-col cols="12" lg="8">
        <v-card class="modules-card" data-testid="learning-course-modules" elevation="0">
          <div class="modules-card__accent-bar" :style="{ background: pathColor(course?.path) }" />
          <div class="modules-card__header">
            <div class="modules-card__title-row">
              <svg class="modules-icon" fill="none" viewBox="0 0 20 20"><rect
                height="12"
                rx="3"
                stroke="currentColor"
                stroke-width="1.5"
                width="16"
                x="2"
                y="4"
              /><path
                d="M6 9l3 2.5L14 7"
                stroke="#E8634A"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="1.5"
              /></svg>
              <span class="modules-card__title">Module Progress</span>
            </div>
            <span class="modules-card__count">{{ modules.length }} modules</span>
          </div>
          <v-divider />
          <div class="module-list">
            <div
              v-for="(module, midx) in modules"
              :key="module.id"
              class="module-row"
              :class="{ 'module-row--done': module.status === 'done', 'module-row--active': module.status === 'in_progress' }"
              :style="{ '--entrance-delay': midx * 40 + 'ms', '--path-color': pathColor(course?.path) }"
            >
              <div class="module-row__indicator">
                <div class="module-row__dot" :class="`module-row__dot--${module.status || 'pending'}`" />
                <div v-if="midx < modules.length - 1" class="module-row__line" :class="{ 'module-row__line--done': module.status === 'done' }" />
              </div>
              <div class="module-row__body">
                <div class="module-row__header">
                  <span class="module-row__title">{{ module.title }}</span>
                  <span class="module-row__badge" :class="`module-row__badge--${module.status || 'pending'}`" :title="statusTooltip(module.status)">
                    {{ statusLabel(module.status) }}
                  </span>
                </div>
                <p class="module-row__sub">{{ module.quizFocus }}</p>
                <div class="module-row__meta">
                  <span class="module-meta-item">
                    <svg class="meta-icon" fill="none" viewBox="0 0 12 12"><circle
                      cx="6"
                      cy="6"
                      r="5"
                      stroke="currentColor"
                      stroke-width="1.2"
                    /><path d="M6 3.5v3l1.5 1" stroke="currentColor" stroke-linecap="round" stroke-width="1.2" /></svg>
                    {{ module.duration }} min
                  </span>
                  <span class="module-meta-item">
                    <svg class="meta-icon" fill="none" viewBox="0 0 12 12"><path
                      d="M2 6l2.5 2.5L10 3.5"
                      stroke="currentColor"
                      stroke-linecap="round"
                      stroke-linejoin="round"
                      stroke-width="1.2"
                    /></svg>
                    Mastery {{ module.mastery }}%
                  </span>
                </div>
                <div class="module-mastery-bar">
                  <div class="mastery-track">
                    <div class="mastery-fill" :style="{ width: (module.mastery || 0) + '%', background: module.status === 'done' ? '#2B8C6F' : pathColor(course?.path) }" />
                  </div>
                </div>
              </div>
              <div class="module-row__action">
                <v-btn
                  class="btn-module"
                  :color="module.status === 'done' ? 'success' : 'primary'"
                  :data-testid="`learning-course-complete-${module.id}`"
                  :disabled="module.status === 'done' || completingModuleId !== ''"
                  :loading="completingModuleId === module.id"
                  size="small"
                  :title="moduleActionTooltip(module.status)"
                  variant="flat"
                  @click="module.status === 'done' ? null : handleCompleteModule(module.id)"
                >
                  {{ completingModuleId === module.id ? 'Processing...' : (module.status === 'done' ? 'Completed' : (module.status === 'in_progress' ? 'Mark Done' : 'Start Learning')) }}
                </v-btn>
              </div>
            </div>
            <div v-if="modules.length === 0" class="modules-empty">
              <svg class="empty-art" fill="none" viewBox="0 0 64 64">
                <circle
                  cx="32"
                  cy="32"
                  fill="rgba(232,99,74,0.06)"
                  r="28"
                  stroke="rgba(232,99,74,0.15)"
                  stroke-width="2"
                />
                <path d="M20 24h24M20 32h16M20 40h10" stroke="rgba(232,99,74,0.3)" stroke-linecap="round" stroke-width="2.5" />
              </svg>
              <p class="empty-title">No module data available</p>
              <p class="empty-sub">Please contact administrator to add course modules</p>
            </div>
          </div>
        </v-card>
      </v-col>

      <v-col cols="12" lg="4">
        <!-- Notes Card -->
        <v-card class="notes-card" elevation="0">
          <div class="notes-card__header">
            <svg class="notes-icon" fill="none" viewBox="0 0 20 20"><path d="M4 4h12v9l-3 3H4V4z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5" /><path
              d="M13 13v-3h3"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1.5"
            /></svg>
            <span>Course Notes</span>
          </div>
          <v-card-text class="pa-4">
            <v-select
              v-model="noteModule"
              class="note-select"
              density="compact"
              hide-details
              item-title="title"
              item-value="value"
              :items="noteModuleOptions"
              label="Select Module"
              variant="outlined"
            />
            <v-textarea
              v-model="noteDraft"
              class="mt-3 note-textarea"
              density="comfortable"
              hide-details
              placeholder="Write the most important point of this lesson..."
              rows="5"
              variant="outlined"
            />
            <v-btn
              block
              class="btn-save-note mt-3"
              color="primary"
              :disabled="savingNote"
              :loading="savingNote"
              variant="flat"
              @click="saveNote"
            >
              <svg v-if="!savingNote" fill="none" style="width:14px;height:14px;margin-right:4px" viewBox="0 0 16 16"><path
                d="M2 8l4 4 8-8"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="1.5"
              /></svg>
              {{ savingNote ? 'Saving...' : 'Save Note' }}
            </v-btn>
          </v-card-text>
        </v-card>

        <!-- Next Step Card -->
        <v-card class="mt-3 next-step-card" elevation="0">
          <div class="next-step-accent" />
          <div class="next-step-body">
            <div class="next-step-icon">
              <svg fill="none" viewBox="0 0 20 20"><path d="M10 2l2.4 5.3L18 8.2 14 12.3l.9 5.7L10 15.3l-4.9 2.7.9-5.7-4-4.1 5.6-.9L10 2z" fill="#F5A623" /></svg>
            </div>
            <div>
              <p class="next-step-label">Next Steps</p>
              <p class="next-step-hint">{{ nextStepHint }}</p>
            </div>
          </div>
          <v-card-actions class="pa-4 pt-0">
            <v-btn
              class="btn-generate-flashcards"
              color="secondary"
              data-testid="learning-course-generate-flashcards"
              :disabled="generatingFlashcards || modules.length === 0"
              :loading="generatingFlashcards"
              variant="tonal"
              @click="handleGenerateFlashcards"
            >
              Generate Flashcards
            </v-btn>
            <v-btn
              class="btn-go-quiz"
              color="primary"
              :disabled="navigatingToQuiz"
              :loading="navigatingToQuiz"
              variant="flat"
              @click="goQuiz"
            >
              Go to Review/Quiz
              <svg fill="none" style="width:10px;height:10px;margin-left:4px" viewBox="0 0 12 12"><path
                d="M2 6h8M7 3l3 3-3 3"
                stroke="currentColor"
                stroke-linecap="round"
                stroke-linejoin="round"
                stroke-width="1.2"
              /></svg>
            </v-btn>
          </v-card-actions>
        </v-card>
      </v-col>
    </v-row>

    <!-- Toast Notification -->
    <transition name="toast-fade">
      <aside v-if="toastText" class="toast">
        <svg fill="none" height="16" viewBox="0 0 24 24" width="16">
          <path d="M12 6v6l4 2m4-4a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-linecap="round" stroke-width="2" />
        </svg>
        {{ toastText }}
      </aside>
    </transition>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { useRoute, useRouter } from 'vue-router'
  import { useLearningHubStore } from '@/apps/learning-hub/stores/learningHub'

  const store = useLearningHubStore()
  const route = useRoute()
  const router = useRouter()

  const noteModule = ref('')
  const noteDraft = ref('')
  const toastText = ref('')
  let toastTimer = null

  // Loading states for anxious users
  const savingNote = ref(false)
  const completingModuleId = ref('')
  const navigatingToQuiz = ref(false)
  const generatingFlashcards = ref(false)

  function showToast (message, duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  const courseId = computed(() => String(route.params.id || ''))
  const course = computed(() => store.activeCourse)
  const modules = computed(() => course.value?.modules || [])

  const pathColorMap = {
    'System Improvement': { color: '#E8634A', bg: 'rgba(232,99,74,0.1)' },
    'Certification Prep': { color: '#4A90D9', bg: 'rgba(74,144,217,0.1)' },
    'Hobbies': { color: '#9C27B0', bg: 'rgba(156,39,176,0.1)' },
    'Career Advancement': { color: '#2B8C6F', bg: 'rgba(43,140,111,0.1)' },
    'default': { color: '#E8634A', bg: 'rgba(232,99,74,0.1)' },
  }

  function pathColor (path = '') {
    return pathColorMap[path]?.color || pathColorMap.default.color
  }

  function pathColorBg (path = '') {
    return pathColorMap[path]?.bg || pathColorMap.default.bg
  }

  const noteModuleOptions = computed(() => modules.value.map(module => ({ title: module.title, value: module.id })))

  const summaryCards = computed(() => {
    return [
      { label: 'Progress', value: `${course.value?.progress || 0}%`, note: `Mastery ${course.value?.mastery || 0}%` },
      { label: 'To Review', value: Number(course.value?.reviewBacklog || 0), note: `Path ${course.value?.path || '--'}` },
      { label: 'Modules', value: modules.value.length, note: `Completed ${course.value?.completedModules || 0}` },
      { label: 'Notes', value: Number(course.value?.noteCount || 0), note: `Flashcards ${store.flashcardCount}` },
    ]
  })

  const nextStepHint = computed(() => {
    const nextModule = modules.value.find(item => item.status !== 'done')
    if (!nextModule) return 'All course modules are completed. Go to quiz page to reinforce mastery.'
    return `Current module "${nextModule.title}" is the next focus. After completion, you can go to quiz page to verify mastery.`
  })

  watch(
    () => noteModule.value,
    value => {
      noteDraft.value = value ? (store.notes[value] || '') : ''
    },
    { immediate: true },
  )

  async function loadCourse () {
    await store.prepareEntry()
    if (!courseId.value) return
    store.startCourse(courseId.value)
    await store.loadCourseDetail(courseId.value)
    if (!noteModule.value && modules.value.length > 0) {
      noteModule.value = modules.value[0].id
    }
  }

  function saveNote () {
    if (!noteModule.value || savingNote.value) return
    savingNote.value = true
    store.addNote(noteModule.value, noteDraft.value)
    setTimeout(() => {
      savingNote.value = false
    }, 400)
  }

  function goQuiz () {
    if (!courseId.value || navigatingToQuiz.value) return
    navigatingToQuiz.value = true
    setTimeout(() => {
      router.push(`/apps/learning-hub/quiz/${courseId.value}`)
      setTimeout(() => {
        navigatingToQuiz.value = false
      }, 500)
    }, 300)
  }

  function handleCompleteModule (moduleId) {
    if (completingModuleId.value) return
    completingModuleId.value = moduleId
    const ok = store.completeModule(moduleId)
    if (!ok) {
      showToast(store.validationMessage || 'Module completion failed')
    }
    setTimeout(() => {
      completingModuleId.value = ''
    }, 400)
  }

  function handleGenerateFlashcards () {
    if (generatingFlashcards.value || modules.value.length === 0) return
    generatingFlashcards.value = true
    const total = store.generateFlashcards(modules.value.map(module => module.id))
    showToast(`Flashcards generated. Total: ${total}`)
    setTimeout(() => {
      generatingFlashcards.value = false
    }, 400)
  }

  onMounted(loadCourse)
  watch(courseId, loadCourse)

  function statusLabel (status = '') {
    if (status === 'done') return 'Mastered'
    if (status === 'in_progress') return 'In Progress'
    return 'Not Started'
  }

  function statusTooltip (status = '') {
    if (status === 'done') return 'Completed. You can go to quiz to verify results.'
    if (status === 'in_progress') return 'Currently studying this module. You can mark it as done.'
    return 'Not yet started. It is recommended to prioritize this.'
  }

  function moduleActionTooltip (status = '') {
    if (status === 'done') return 'This module is completed. You can go to quiz page.'
    if (status === 'in_progress') return 'Click to mark this module as complete.'
    return 'Click to start studying this module.'
  }
</script>

<style scoped>
.course-page {
  position: relative;
  max-width: 1240px;
  margin: 0 auto;
  padding: 18px 14px 24px;
  background:
    radial-gradient(circle at 95% 5%, rgba(232, 99, 74, 0.08) 0%, transparent 40%),
    radial-gradient(circle at 5% 90%, rgba(74, 144, 217, 0.06) 0%, transparent 35%),
    linear-gradient(180deg, #FFF9F6 0%, #FFFCF9 50%, #F7F4F0 100%);
  min-height: 100vh;
  overflow: hidden;
}

.bg-grid {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  background-image:
    linear-gradient(rgba(232,99,74,0.022) 1px, transparent 1px),
    linear-gradient(90deg, rgba(232,99,74,0.022) 1px, transparent 1px);
  background-size: 40px 40px;
  mask-image: radial-gradient(ellipse at center, black 0%, transparent 70%);
  -webkit-mask-image: radial-gradient(ellipse at center, black 0%, transparent 70%);
}

.bg-orb {
  position: fixed;
  border-radius: 50%;
  pointer-events: none;
  z-index: 0;
}

.bg-orb--1 {
  top: -80px;
  right: -80px;
  width: 320px;
  height: 320px;
  background: radial-gradient(circle, rgba(232,99,74,0.07) 0%, transparent 70%);
}

.bg-orb--2 {
  bottom: 40px;
  left: -60px;
  width: 240px;
  height: 240px;
  background: radial-gradient(circle, rgba(74,144,217,0.06) 0%, transparent 70%);
  animation-delay: -3s;
  animation-duration: 10s;
}

/* Hero */
.page-hero {
  position: relative;
  z-index: 1;
}

.breadcrumb {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 8px;
}

.breadcrumb-link {
  background: none;
  border: none;
  padding: 0;
  font-size: 0.78rem;
  color: rgba(232,99,74,0.7);
  font-weight: 600;
  cursor: pointer;
  transition: color 0.15s;
}

.breadcrumb-link:hover {
  color: #E8634A;
}

.breadcrumb-sep {
  width: 12px;
  height: 12px;
  color: rgba(43,36,32,0.3);
}

.breadcrumb-current {
  font-size: 0.78rem;
  color: rgba(43,36,32,0.5);
  font-weight: 500;
}

.page-label {
  margin: 0;
  font-size: 0.74rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(232, 99, 74, 0.7);
  font-weight: 600;
}

.page-title {
  margin: 4px 0 0;
  font-size: 1.85rem;
  font-weight: 900;
  color: #2B2420;
  letter-spacing: -0.02em;
}

.page-note {
  margin: 6px 0 0;
  font-size: 0.88rem;
  color: rgba(43,36,32,0.5);
}

.page-tags {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  flex-wrap: wrap;
}

.page-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 10px;
  border-radius: 999px;
  border: 1px solid;
  font-size: 0.68rem;
  font-weight: 700;
}

.page-tag--path {}

.page-tag--level {
  background: rgba(74,144,217,0.08);
  border-color: rgba(74,144,217,0.18);
  color: #4A90D9;
}

.page-tag--done {
  background: rgba(43,140,111,0.1);
  border-color: rgba(43,140,111,0.25);
  color: #2B8C6F;
}

.tag-check { width: 9px; height: 9px; }

.nav-btns {
  flex-shrink: 0;
  position: relative;
  z-index: 1;
}

.btn-quiz-entry {
  background: linear-gradient(135deg, #E8634A 0%, #FF7043 100%) !important;
  color: white !important;
  font-weight: 700 !important;
  border-radius: 999px !important;
  box-shadow: 0 3px 12px rgba(232,99,74,0.3) !important;
}

/* Progress Banner */
.progress-banner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  padding: 16px 20px;
  border-radius: 20px;
  background: rgba(255,255,255,0.97);
  border: 1.5px solid rgba(232,99,74,0.1);
  box-shadow: 0 4px 20px rgba(232,99,74,0.07);
  margin-bottom: 4px;
  position: relative;
  z-index: 1;
  animation: slide-in 0.4s ease-out both;
}

@keyframes slide-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

.progress-banner__left {
  display: flex;
  align-items: center;
  gap: 14px;
}

.progress-banner__ring {
  position: relative;
  width: 60px;
  height: 60px;
  flex-shrink: 0;
}

.progress-banner__ring svg {
  width: 100%;
  height: 100%;
  transform: rotate(-90deg);
}

.ring-bg { stroke: rgba(0,0,0,0.07); }

.ring-fill {
  stroke: var(--path-color, #E8634A);
  stroke-linecap: round;
  transition: stroke-dasharray 0.6s ease;
  filter: drop-shadow(0 0 5px color-mix(in srgb, var(--path-color, #E8634A) 50%, transparent));
}

.ring-text {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  font-size: 0.72rem;
  font-weight: 800;
  color: var(--path-color, #E8634A);
  letter-spacing: -0.02em;
}

.progress-banner__label {
  margin: 0;
  font-size: 0.95rem;
  font-weight: 800;
  color: #2B2420;
  letter-spacing: -0.01em;
}

.progress-banner__sub {
  margin: 4px 0 0;
  font-size: 0.78rem;
  color: rgba(43,36,32,0.5);
}

.progress-banner__bar-wrap {
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  max-width: 280px;
}

.progress-banner__bar {
  flex: 1;
  height: 6px;
  border-radius: 999px;
  background: rgba(0,0,0,0.07);
  overflow: hidden;
}

.progress-banner__fill {
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--path-color, #E8634A), color-mix(in srgb, var(--path-color, #E8634A) 70%, #FF8A65));
  transition: width 0.8s ease;
}

.progress-banner__pct {
  font-size: 0.72rem;
  font-weight: 700;
  color: var(--path-color, #E8634A);
  min-width: 32px;
}

/* Modules Card */
.modules-card {
  position: relative;
  border-radius: 20px;
  background: rgba(255,255,255,0.97);
  border: 1.5px solid rgba(232,99,74,0.1);
  box-shadow: 0 4px 24px rgba(232,99,74,0.07);
  overflow: hidden;
}

.modules-card__accent-bar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
}

.modules-card__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px 14px;
}

.modules-card__title-row {
  display: flex;
  align-items: center;
  gap: 8px;
}

.modules-icon {
  width: 18px;
  height: 18px;
  color: #E8634A;
}

.modules-card__title {
  font-size: 1rem;
  font-weight: 800;
  color: #2B2420;
}

.modules-card__count {
  font-size: 0.72rem;
  color: rgba(43,36,32,0.5);
  font-weight: 600;
}

/* Module List */
.module-list {
  padding: 8px 20px 20px;
}

.module-row {
  display: flex;
  gap: 14px;
  padding: 14px 0;
  border-bottom: 1px solid rgba(0,0,0,0.05);
  animation: module-in 0.4s ease-out both;
  animation-delay: var(--entrance-delay, 0ms);
}

@keyframes module-in {
  from { opacity: 0; transform: translateX(-8px); }
  to { opacity: 1; transform: translateX(0); }
}

.module-row:last-child { border-bottom: none; }

.module-row--done .module-row__title { color: rgba(43,36,32,0.45); }
.module-row--done .module-row__sub { color: rgba(43,36,32,0.35); }

.module-row__indicator {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 4px;
  flex-shrink: 0;
}

.module-row__dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  border: 2px solid rgba(43,36,32,0.2);
  background: white;
  flex-shrink: 0;
  transition: all 0.3s;
}

.module-row__dot--done {
  background: #2B8C6F;
  border-color: #2B8C6F;
}

.module-row__dot--in_progress {
  background: var(--path-color, #E8634A);
  border-color: var(--path-color, #E8634A);
  animation: dot-pulse 1.5s ease-in-out infinite;
}

@keyframes dot-pulse {
  0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--path-color, #E8634A) 40%, transparent); }
  50% { box-shadow: 0 0 0 6px color-mix(in srgb, var(--path-color, #E8634A) 0%, transparent); }
}

.module-row__line {
  width: 2px;
  flex: 1;
  min-height: 20px;
  background: rgba(0,0,0,0.08);
  margin-top: 4px;
  transition: background 0.3s;
}

.module-row__line--done { background: #2B8C6F; }

.module-row__body {
  flex: 1;
  min-width: 0;
}

.module-row__header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}

.module-row__title {
  font-size: 0.95rem;
  font-weight: 700;
  color: #2B2420;
}

.module-row__badge {
  font-size: 0.62rem;
  font-weight: 700;
  padding: 2px 7px;
  border-radius: 999px;
  letter-spacing: 0.02em;
}

.module-row__badge--done {
  background: rgba(43,140,111,0.1);
  border: 1px solid rgba(43,140,111,0.25);
  color: #2B8C6F;
}

.module-row__badge--in_progress {
  background: rgba(232,99,74,0.1);
  border: 1px solid rgba(232,99,74,0.2);
  color: #E8634A;
}

.module-row__badge--pending {
  background: rgba(43,36,32,0.05);
  border: 1px solid rgba(43,36,32,0.1);
  color: rgba(43,36,32,0.5);
}

.module-row__sub {
  margin: 0 0 8px;
  font-size: 0.78rem;
  color: rgba(43,36,32,0.5);
}

.module-row__meta {
  display: flex;
  gap: 12px;
  margin-bottom: 8px;
}

.module-meta-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 0.72rem;
  color: rgba(43,36,32,0.5);
  font-weight: 500;
}

.meta-icon {
  width: 11px;
  height: 11px;
  color: rgba(43,36,32,0.4);
}

.module-mastery-bar {
  display: flex;
  align-items: center;
  gap: 8px;
}

.mastery-track {
  flex: 1;
  height: 4px;
  border-radius: 999px;
  background: rgba(0,0,0,0.06);
  overflow: hidden;
}

.mastery-fill {
  height: 100%;
  border-radius: 999px;
  transition: width 0.8s ease;
  opacity: 0.75;
}

.module-row__action {
  display: flex;
  align-items: flex-start;
  flex-shrink: 0;
}

.btn-module {
  border-radius: 999px !important;
  font-weight: 700 !important;
  font-size: 0.78rem !important;
}

/* Modules empty */
.modules-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 40px 20px;
}

.empty-art { width: 64px; height: 64px; margin-bottom: 12px; }
.empty-title { margin: 0 0 4px; font-size: 0.95rem; font-weight: 700; color: rgba(43,36,32,0.6); }
.empty-sub { margin: 0; font-size: 0.8rem; color: rgba(43,36,32,0.4); }

/* Notes Card */
.notes-card {
  border-radius: 20px;
  background: rgba(255,255,255,0.97);
  border: 1.5px solid rgba(232,99,74,0.1);
  box-shadow: 0 4px 24px rgba(232,99,74,0.07);
  overflow: hidden;
}

.notes-card__header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 16px 20px 0;
  font-size: 1rem;
  font-weight: 800;
  color: #2B2420;
}

.notes-icon {
  width: 18px;
  height: 18px;
  color: #E8634A;
}

.note-select :deep(.v-field) {
  border-radius: 12px !important;
}

.note-textarea :deep(.v-field) {
  border-radius: 14px !important;
}

.btn-save-note {
  border-radius: 999px !important;
  font-weight: 700 !important;
}

/* Next Step Card */
.next-step-card {
  position: relative;
  border-radius: 20px;
  background: linear-gradient(135deg, rgba(255,255,255,0.98), rgba(255,250,235,0.7));
  border: 1.5px solid rgba(245,166,35,0.2);
  box-shadow: 0 4px 24px rgba(245,166,35,0.08);
  overflow: hidden;
}

.next-step-accent {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #F5A623, #FFD54F, #F5A623);
}

.next-step-body {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 16px 16px 0;
}

.next-step-icon {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 12px;
  background: rgba(245,166,35,0.12);
  flex-shrink: 0;
}

.next-step-icon svg { width: 20px; height: 20px; }

.next-step-label {
  margin: 0 0 4px;
  font-size: 0.72rem;
  color: rgba(43,36,32,0.5);
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}

.next-step-hint {
  margin: 0;
  font-size: 0.85rem;
  color: #2B2420;
  line-height: 1.5;
}

.btn-go-quiz {
  border-radius: 999px !important;
  font-weight: 700 !important;
  font-size: 0.85rem !important;
}

/* Summary Cards (hidden but kept for compatibility) */
.summary-card {
  display: none;
}

/* Toast Notification */
.toast {
  position: fixed;
  bottom: 24px;
  left: 50%;
  transform: translateX(-50%);
  background: linear-gradient(135deg, #E8634A, #FF7043);
  color: white;
  padding: 12px 20px;
  border-radius: 10px;
  font-size: 14px;
  font-weight: 500;
  display: flex;
  align-items: center;
  gap: 8px;
  box-shadow: 0 4px 16px rgba(232, 99, 74, 0.4);
  z-index: 9999;
}

.toast-fade-enter-active,
.toast-fade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.toast-fade-enter-from,
.toast-fade-leave-to {
  opacity: 0;
  transform: translateX(-50%) translateY(10px);
}

/* Responsive */
@media (max-width: 980px) {
  .progress-banner { flex-direction: column; align-items: flex-start; }
  .progress-banner__bar-wrap { max-width: 100%; width: 100%; }
  .module-row { flex-direction: column; gap: 10px; }
  .module-row__indicator { flex-direction: row; padding-top: 0; }
  .module-row__line { display: none; }
}
</style>
