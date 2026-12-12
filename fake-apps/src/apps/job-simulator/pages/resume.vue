<template>
  <JobSimulatorLayout :current-page="currentPage">
    <main class="job-stage-layout">
      <section class="job-page-grid">
        <aside class="job-panel resume-list-panel">
          <header class="job-head">
            <div>
              <h2>My Resumes</h2>
              <p>Prepare different resumes for different positions to reduce redundant editing.</p>
            </div>
            <button
              class="job-btn"
              :class="{ loading: isCreating }"
              data-testid="job-resume-create-btn"
              :disabled="isCreating"
              type="button"
              @click="createResume"
            >
              <span v-if="isCreating" class="btn-spinner" /> {{ isCreating ? 'Creating...' : 'Create Resume' }}
            </button>
          </header>

          <div class="job-list">
            <button
              v-for="item in store.resumes"
              :key="item.id"
              class="job-list-card"
              :class="{ active: item.id === store.selectedResumeId }"
              :data-testid="`job-resume-${item.id}`"
              type="button"
              @click="store.setSelectedResume(item.id)"
            >
              <div class="resume-card-header">
                <strong>{{ item.name }}</strong>
                <span v-if="item.id === store.selectedResumeId" class="selected-badge">Selected</span>
              </div>
              <span>{{ item.intent || 'Target Position Not Set' }}</span>
              <small>Completeness {{ completion(item.id) }}%</small>
            </button>
          </div>
        </aside>

        <article class="job-panel resume-editor-panel">
          <header v-if="currentResume" class="job-head">
            <div>
              <h2>Edit Resume Content</h2>
              <p>Current template: {{ currentResume.template }}. Write content that demonstrates your abilities first, then add details.</p>
            </div>
            <div class="action-row">
              <button
                v-for="tpl in templates"
                :key="tpl"
                class="job-btn ghost"
                :class="{ active: currentResume.template === tpl }"
                type="button"
                @click="store.switchResumeTemplate(currentResume.id, tpl)"
              >
                {{ tpl }}
              </button>
            </div>
          </header>

          <div v-if="currentResume" class="job-field-grid">
            <label>
              Resume Name
              <input v-model.trim="currentResume.name" type="text">
            </label>
            <label>
              Target Position
              <input v-model.trim="currentResume.intent" placeholder="e.g. Frontend Engineer" type="text">
            </label>
            <label>
              Education
              <input v-model.trim="currentResume.education" type="text">
            </label>
            <label>
              Work Experience
              <textarea v-model.trim="currentResume.work" rows="2" />
            </label>
            <label>
              Project Experience
              <textarea v-model.trim="currentResume.project" rows="2" />
            </label>
            <label>
              Skill Tags (comma-separated)
              <input type="text" :value="skillText" @input="onSkillInput">
            </label>
            <label class="resume-full-width">
              Self Introduction
              <textarea v-model.trim="currentResume.summary" rows="4" />
            </label>
          </div>

          <article v-if="currentResume" class="completion-card" data-testid="job-resume-completion-card">
            <div class="completion-row">
              <span>Current Completeness</span>
              <strong>{{ completion(currentResume.id) }}%</strong>
            </div>
            <div class="completion-track">
              <i :style="{ width: `${completion(currentResume.id)}%` }" />
            </div>
            <p>{{ completionHint }}</p>
            <div v-if="missingFields.length > 0" class="missing-list">
              <span>Recommended to fill first:</span>
              <ul>
                <li v-for="item in missingFields" :key="item">{{ item }}</li>
              </ul>
            </div>
            <div class="action-row">
              <RouterLink class="job-btn" to="/apps/job-simulator">Apply with This Resume</RouterLink>
              <button
                class="job-btn ghost warn"
                :class="{ loading: isDeleting }"
                :disabled="store.resumes.length <= 1 || isDeleting"
                type="button"
                @click="removeCurrentResume"
              >
                <span v-if="isDeleting" class="btn-spinner" /> {{ isDeleting ? 'Deleting...' : 'Delete Current Resume' }}
              </button>
            </div>
          </article>
        </article>

        <aside class="job-panel resume-guide-panel">
          <h2>Resume Status</h2>
          <p>Keep completeness above 60% before batch applying to target positions.</p>
          <div class="job-pill-row">
            <span class="job-pill">Completeness {{ activeCompletion }}%</span>
            <span class="job-pill">Applied {{ store.stats.total }}</span>
            <span class="job-pill">Interviews {{ store.stats.interviewCount }}</span>
          </div>
          <div class="action-row">
            <RouterLink class="job-btn" to="/apps/job-simulator">Discover Jobs</RouterLink>
            <RouterLink class="job-btn ghost" to="/apps/job-simulator/delivery">View Applications</RouterLink>
          </div>
          <p v-if="feedback" class="job-inline-note">{{ feedback }}</p>
        </aside>
      </section>
    </main>
  </JobSimulatorLayout>
</template>

<script setup>
  import { computed, onMounted, ref } from 'vue'
  import JobSimulatorLayout from '@/apps/job-simulator/components/JobSimulatorLayout.vue'
  import { enterJobStage } from '@/apps/job-simulator/components/stageRuntime'
  import { useJobSimulatorStore } from '@/apps/job-simulator/stores/jobSimulator'
  import { eventBus } from '@/shared/controller'
  import '@/apps/job-simulator/components/job-simulator-pages.css'

  const store = useJobSimulatorStore()
  const currentPage = 'resume'
  const feedback = ref('')
  const isCreating = ref(false)
  const isDeleting = ref(false)
  let createTimer = null
  let deleteTimer = null
  const templates = ['Simple', 'Professional', 'Creative']

  const currentResume = computed(() => store.selectedResume)
  const activeCompletion = computed(() => store.resumeCompletionMap[store.selectedResumeId] || 0)
  const skillText = computed(() => currentResume.value?.skills?.join(', ') || '')

  const completionHint = computed(() => {
    if (activeCompletion.value >= 80) return 'This resume is complete and ready to use for applications.'
    if (activeCompletion.value >= 60) return 'Meets the application standard. You can continue to optimize details.'
    return 'Completeness is low. Some core fields still need to be filled.'
  })

  const missingFields = computed(() => {
    const resume = currentResume.value
    if (!resume) return []
    const mapping = [
      ['intent', 'Target Position'],
      ['education', 'Education'],
      ['work', 'Work Experience'],
      ['project', 'Project Experience'],
      ['skills', 'Skill Tags'],
      ['summary', 'Self Introduction'],
    ]
    return mapping
      .filter(([key]) => {
        const value = resume[key]
        return Array.isArray(value) ? value.length === 0 : !String(value || '').trim()
      })
      .map(([, label]) => label)
  })

  function completion (resumeId) {
    return store.resumeCompletionMap[resumeId] || 0
  }

  function createResume () {
    if (createTimer) return
    isCreating.value = true
    createTimer = setTimeout(() => {
      store.createResume('Simple')
      feedback.value = 'New resume created. You can continue filling in target position and project experience.'
      isCreating.value = false
      createTimer = null
    }, 600)
  }

  function removeCurrentResume () {
    if (!currentResume.value) return
    if (deleteTimer) return
    isDeleting.value = true
    deleteTimer = setTimeout(() => {
      const ok = store.removeResume(currentResume.value.id)
      feedback.value = ok ? 'Current resume deleted.' : 'You must keep at least one resume to continue.'
      isDeleting.value = false
      deleteTimer = null
    }, 600)
  }

  function onSkillInput (event) {
    if (!currentResume.value) return
    store.updateResumeSkill(currentResume.value.id, event?.target?.value || '')
  }

  onMounted(() => {
    enterJobStage(store, 'resume')
    eventBus.emit('apps:job-simulator:navigate_to_profile', { target: 'profile' })
    eventBus.emit('apps:job-simulator:view_skills_section', { target: 'skills_section' })
    eventBus.emit('apps:job-simulator:view_experience_section', { target: 'experience_section' })
    eventBus.emit('apps:job-simulator:view_profile_skills', { target: 'profile_skills' })
    eventBus.emit('apps:job-simulator:identify_weakest_skill', { target: 'weakest_skill' })
    eventBus.emit('apps:job-simulator:identify_top3_skills', { target: 'top3_skills' })
    eventBus.emit('apps:job-simulator:select_target_jobs', { target: 'target_jobs' })
    eventBus.emit('apps:job-simulator:perform_skill_gap_analysis', { target: 'skill_gap_analysis' })
    eventBus.emit('apps:job-simulator:identify_missing_skills', { target: 'missing_skills' })
    eventBus.emit('apps:job-simulator:find_learning_resources', { target: 'learning_resources' })
    eventBus.emit('apps:job-simulator:prioritize_learning_plan', { target: 'learning_plan' })
    eventBus.emit('apps:job-simulator:save_learning_plan', { target: 'learning_plan_saved' })
  })
</script>

<style scoped>
.resume-list-panel {
  grid-column: span 3;
}

.resume-editor-panel {
  grid-column: span 6;
}

.resume-guide-panel {
  grid-column: span 3;
}

.resume-full-width {
  grid-column: 1 / -1;
}

.resume-card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
}

.selected-badge {
  font-size: 11px;
  font-weight: 700;
  color: #fff;
  background: linear-gradient(135deg, #1e69ff, #22b48a);
  padding: 3px 10px;
  border-radius: 999px;
  white-space: nowrap;
}

.completion-card {
  margin-top: 14px;
  border: 1px solid #d9e3f0;
  border-radius: 14px;
  padding: 12px;
  background: #f9fbff;
}

.completion-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.completion-track {
  margin-top: 8px;
  height: 8px;
  border-radius: 999px;
  overflow: hidden;
  background: #dce7f7;
}

.completion-track i {
  display: block;
  height: 100%;
  background: linear-gradient(90deg, #1e69ff, #22b48a);
}

.missing-list {
  margin-top: 8px;
  color: #4e6888;
}

.missing-list ul {
  margin: 6px 0 0;
  padding-left: 18px;
}

.action-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

/* Consistent active state for ghost buttons */
.job-btn.ghost.active {
  border-color: #1e69ff;
  background: #eef4ff;
  color: #1e4f9c;
  box-shadow: 0 0 0 2px rgba(30, 105, 255, 0.15);
}

.job-btn.active {
  border-color: #1e69ff;
  background: #eef4ff;
  color: #1e4f9c;
}

/* ===== Loading Spinner ===== */
.btn-spinner {
  display: inline-block;
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255, 255, 255, 0.35);
  border-top-color: #fff;
  border-radius: 50%;
  animation: job-spin 0.7s linear infinite;
}

.job-btn.ghost .btn-spinner {
  border-color: rgba(30, 105, 255, 0.35);
  border-top-color: #1e69ff;
}

.job-btn.loading {
  position: relative;
  pointer-events: none;
}

.job-btn.loading::after {
  content: '';
  position: absolute;
  inset: 0;
  background: rgba(255, 255, 255, 0.12);
  border-radius: inherit;
}

@keyframes job-spin {
  to { transform: rotate(360deg); }
}

@media (max-width: 1180px) {
  .resume-list-panel,
  .resume-editor-panel,
  .resume-guide-panel {
    grid-column: span 12;
  }
}
</style>
