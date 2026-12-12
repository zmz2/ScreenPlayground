<template>
  <v-container class="add-course-page" data-testid="learning-add-course-page" fluid>
    <div class="bg-grid" />
    <div class="bg-orb bg-orb--1" />
    <div class="bg-orb bg-orb--2" />

    <v-row align="center" class="mb-4" justify="space-between">
      <div class="page-hero">
        <div class="breadcrumb">
          <button class="breadcrumb-link" @click="router.push('/apps/learning-hub')">Today's Learning</button>
          <svg class="breadcrumb-sep" fill="none" viewBox="0 0 12 12">
            <path
              d="M4 2l4 4-4 4"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1.2"
            />
          </svg>
          <span class="breadcrumb-current">Add Custom Course</span>
        </div>
        <h1 class="page-title">Add Custom Course</h1>
        <p class="page-note">Fill in course details to create your personalized learning path</p>
      </div>
    </v-row>

    <v-row class="mt-4" dense>
      <v-col cols="12" lg="8">
        <v-card class="form-card" elevation="0">
          <div class="form-card__accent-bar" />
          <v-card-text class="pa-6">
            <v-form ref="formRef" v-model="formValid">
              <h3 class="form-section-title">Basic Information</h3>

              <v-text-field
                v-model="form.title"
                class="mt-3"
                density="comfortable"
                hide-details="auto"
                label="Course Name *"
                placeholder="e.g., Vue 3 Composition API Practice"
                :rules="[v => !!v || 'Please enter course name']"
                variant="outlined"
              />

              <v-text-field
                v-model="form.subtitle"
                class="mt-3"
                density="comfortable"
                hide-details="auto"
                label="Course Subtitle"
                placeholder="One sentence describing the course's core value"
                variant="outlined"
              />

              <v-textarea
                v-model="form.expectedOutcome"
                class="mt-3"
                density="comfortable"
                hide-details="auto"
                label="Expected Outcome"
                placeholder="What you will be able to do after completing this course..."
                rows="3"
                variant="outlined"
              />

              <v-row class="mt-3" dense>
                <v-col cols="6">
                  <v-select
                    v-model="form.category"
                    density="comfortable"
                    hide-details
                    item-title="label"
                    item-value="value"
                    :items="categoryOptions"
                    label="Category"
                    variant="outlined"
                  />
                </v-col>
                <v-col cols="6">
                  <v-select
                    v-model="form.level"
                    density="comfortable"
                    hide-details
                    item-title="label"
                    item-value="value"
                    :items="levelOptions"
                    label="Difficulty"
                    variant="outlined"
                  />
                </v-col>
              </v-row>

              <v-row class="mt-3" dense>
                <v-col cols="6">
                  <v-select
                    v-model="form.path"
                    density="comfortable"
                    hide-details
                    item-title="label"
                    item-value="value"
                    :items="pathOptions"
                    label="Learning Path"
                    variant="outlined"
                  />
                </v-col>
                <v-col cols="6">
                  <v-combobox
                    v-model="form.tags"
                    chips
                    density="comfortable"
                    hide-details
                    label="Tags (press Enter to add)"
                    multiple
                    placeholder="Type tag and press Enter"
                    variant="outlined"
                  />
                </v-col>
              </v-row>

              <v-divider class="mt-6 mb-4" />

              <h3 class="form-section-title">
                Course Modules
                <v-chip class="ml-2" color="primary" size="x-small" variant="flat">
                  {{ form.modules.length }}
                </v-chip>
              </h3>
              <p class="form-section-sub">Add at least 1 module, 3-6 recommended</p>

              <div v-for="(mod, idx) in form.modules" :key="mod._uid" class="module-form-card">
                <div class="module-form-card__header">
                  <span class="module-form-card__num">{{ idx + 1 }}</span>
                  <span class="module-form-card__title">Module</span>
                  <v-spacer />
                  <v-btn
                    v-if="form.modules.length > 1"
                    class="btn-remove-module"
                    color="error"
                    icon
                    size="x-small"
                    variant="text"
                    @click="removeModule(idx)"
                  >
                    <svg fill="none" viewBox="0 0 16 16"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" /></svg>
                  </v-btn>
                </div>
                <div class="module-form-card__body">
                  <v-text-field
                    v-model="mod.title"
                    density="compact"
                    hide-details="auto"
                    label="Module Name *"
                    placeholder="e.g., Getting Started with Basics"
                    :rules="[v => !!v || 'Please enter module name']"
                    variant="outlined"
                  />
                  <v-row class="mt-2" dense>
                    <v-col cols="6">
                      <v-text-field
                        v-model.number="mod.duration"
                        density="compact"
                        hide-details
                        label="Duration (minutes)"
                        :max="120"
                        :min="5"
                        type="number"
                        variant="outlined"
                      />
                    </v-col>
                  </v-row>
                </div>
              </div>

              <v-btn
                block
                class="btn-add-module mt-4"
                color="primary"
                variant="outlined"
                @click="addModule"
              >
                <svg fill="none" style="width:16px;height:16px;margin-right:6px" viewBox="0 0 16 16">
                  <path d="M8 3v10M3 8h10" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" />
                </svg>
                Add Module
              </v-btn>

              <v-divider class="mt-6 mb-4" />

              <v-btn
                block
                class="btn-submit-course"
                color="primary"
                data-testid="learning-add-course-submit"
                :disabled="!formValid || submitting"
                :loading="submitting"
                size="large"
                variant="flat"
                @click="handleSubmit"
              >
                <svg v-if="!submitting" fill="none" style="width:18px;height:18px;margin-right:8px" viewBox="0 0 20 20">
                  <path d="M10 2C10 2 5 7 5 11C5 13.8 7.2 16 10 16.5C12.8 16 15 13.8 15 11C15 7 10 2 10 2Z" fill="currentColor" />
                </svg>
                {{ submitting ? 'Creating...' : 'Create Course' }}
              </v-btn>
            </v-form>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" lg="4">
        <v-card class="preview-card" elevation="0">
          <div class="preview-card__accent-bar" />
          <v-card-text class="pa-5">
            <h3 class="preview-title">Course Preview</h3>

            <div class="preview-preview">
              <div class="preview-preview__title">{{ form.title || 'Course Name' }}</div>
              <div v-if="form.subtitle" class="preview-preview__sub">{{ form.subtitle }}</div>

              <div class="preview-tags">
                <span class="preview-tag" :style="{ background: pathColorBg(form.path), color: pathColor(form.path), borderColor: pathColor(form.path) + '30' }">
                  {{ form.path || 'Not set' }}
                </span>
                <span class="preview-tag preview-tag--level">{{ form.level || 'Not set' }}</span>
                <span v-for="tag in form.tags.slice(0, 3)" :key="tag" class="preview-tag preview-tag--custom">
                  {{ tag }}
                </span>
              </div>

              <div class="preview-stats">
                <div class="preview-stat">
                  <span class="preview-stat__val">{{ form.modules.length }}</span>
                  <span class="preview-stat__lbl">Modules</span>
                </div>
                <div class="preview-stat-div" />
                <div class="preview-stat">
                  <span class="preview-stat__val">{{ totalDuration }}</span>
                  <span class="preview-stat__lbl">Total Duration</span>
                </div>
                <div class="preview-stat-div" />
                <div class="preview-stat">
                  <span class="preview-stat__val">{{ form.category || 'Not set' }}</span>
                  <span class="preview-stat__lbl">Category</span>
                </div>
              </div>

              <div v-if="form.modules.length > 0" class="preview-modules">
                <div v-for="(mod, idx) in form.modules" :key="mod._uid" class="preview-module">
                  <span class="preview-module__num">{{ idx + 1 }}</span>
                  <span class="preview-module__title">{{ mod.title || 'Unnamed Module' }}</span>
                  <span class="preview-module__dur">{{ mod.duration || 15 }}min</span>
                </div>
              </div>
              <div v-else class="preview-empty">
                No modules added yet
              </div>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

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
  import { computed, onMounted, reactive, ref } from 'vue'
  import { useRouter } from 'vue-router'
  import { useLearningHubStore } from '@/apps/learning-hub/stores/learningHub'

  const store = useLearningHubStore()
  const router = useRouter()

  const formRef = ref(null)
  const formValid = ref(false)
  const submitting = ref(false)
  const toastText = ref('')
  let toastTimer = null

  function showToast (message, duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  let _moduleUid = 0
  function makeModuleUid () {
    return ++_moduleUid
  }

  const form = reactive({
    title: '',
    subtitle: '',
    expectedOutcome: '',
    category: 'Technology',
    level: 'Beginner',
    path: 'System Improvement',
    tags: [],
    modules: [
      { _uid: makeModuleUid(), title: '', duration: 15 },
    ],
  })

  const categoryOptions = [
    { label: 'Technology', value: 'Technology' },
    { label: 'Design', value: 'Design' },
    { label: 'Product', value: 'Product' },
    { label: 'Operations', value: 'Operations' },
    { label: 'Data', value: 'Data' },
  ]

  const levelOptions = [
    { label: 'Beginner', value: 'Beginner' },
    { label: 'Intermediate', value: 'Intermediate' },
    { label: 'Advanced', value: 'Advanced' },
  ]

  const pathOptions = [
    { label: 'System Improvement', value: 'System Improvement' },
    { label: 'Certification Prep', value: 'Certification Prep' },
    { label: 'Hobbies', value: 'Hobbies' },
    { label: 'Career Advancement', value: 'Career Advancement' },
  ]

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

  const totalDuration = computed(() => form.modules.reduce((sum, m) => sum + (Number(m.duration) || 0), 0))

  function addModule () {
    form.modules.push({ _uid: makeModuleUid(), title: '', duration: 15 })
  }

  function removeModule (idx) {
    if (form.modules.length <= 1) return
    form.modules.splice(idx, 1)
  }

  async function handleSubmit () {
    if (!formValid.value || submitting.value) return
    const hasEmptyName = form.modules.some(m => !m.title.trim())
    if (hasEmptyName) {
      showToast('Please fill in names for all modules')
      return
    }
    if (!form.title.trim()) {
      showToast('Please fill in course name')
      return
    }
    submitting.value = true
    try {
      const course = await store.addCustomCourse({
        title: form.title.trim(),
        subtitle: form.subtitle.trim(),
        expectedOutcome: form.expectedOutcome.trim(),
        category: form.category,
        level: form.level,
        path: form.path,
        tags: form.tags.filter(t => t && t.trim()),
        modules: form.modules.map(m => ({
          title: m.title.trim(),
          duration: Number(m.duration) || 15,
        })),
      })
      if (course) {
        showToast(`Course "${course.title}" created successfully!`)
        setTimeout(() => {
          router.push(`/apps/learning-hub/course/${course.id}`)
        }, 800)
      } else {
        showToast('Course creation failed, please try again')
      }
    } catch (error) {
      showToast('Course creation failed: ' + (error.message || 'Unknown error'))
    } finally {
      submitting.value = false
    }
  }

  onMounted(async () => {
    await store.prepareEntry()
  })
</script>

<style scoped>
.add-course-page {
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
  animation: orb-float 8s ease-in-out infinite;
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

@keyframes orb-float {
  0%, 100% { transform: translate(0, 0) scale(1); }
  33% { transform: translate(8px, -12px) scale(1.03); }
  66% { transform: translate(-6px, 8px) scale(0.97); }
}

.page-hero { position: relative; z-index: 1; }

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

.breadcrumb-link:hover { color: #E8634A; }

.breadcrumb-sep { width: 12px; height: 12px; color: rgba(43,36,32,0.3); }

.breadcrumb-current {
  font-size: 0.78rem;
  color: rgba(43,36,32,0.5);
  font-weight: 500;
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

.form-card {
  position: relative;
  border-radius: 20px;
  background: rgba(255,255,255,0.97);
  border: 1.5px solid rgba(232,99,74,0.1);
  box-shadow: 0 4px 24px rgba(232,99,74,0.07);
  overflow: hidden;
}

.form-card__accent-bar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #E8634A, #FF7043);
}

.form-section-title {
  margin: 0;
  font-size: 1.05rem;
  font-weight: 800;
  color: #2B2420;
}

.form-section-sub {
  margin: 4px 0 0;
  font-size: 0.76rem;
  color: rgba(43,36,32,0.5);
}

.module-form-card {
  border-radius: 12px;
  border: 1px solid rgba(0,0,0,0.06);
  background: rgba(255,255,255,0.9);
  margin-bottom: 12px;
  overflow: hidden;
  animation: module-in 0.3s ease-out;
}

@keyframes module-in {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

.module-form-card__header {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 14px;
  background: rgba(232,99,74,0.04);
  border-bottom: 1px solid rgba(0,0,0,0.04);
}

.module-form-card__num {
  display: grid;
  place-items: center;
  width: 22px;
  height: 22px;
  border-radius: 6px;
  background: rgba(232,99,74,0.12);
  color: #E8634A;
  font-size: 0.72rem;
  font-weight: 800;
}

.module-form-card__title {
  font-size: 0.82rem;
  font-weight: 700;
  color: #2B2420;
}

.btn-remove-module {
  min-height: 24px !important;
  min-width: 24px !important;
}

.module-form-card__body {
  padding: 12px 14px;
}

.btn-add-module {
  border-radius: 999px !important;
  font-weight: 700 !important;
  border-color: rgba(232,99,74,0.25) !important;
  color: #E8634A !important;
}

.btn-submit-course {
  background: linear-gradient(135deg, #FF7043 0%, #FF5722 100%) !important;
  color: white !important;
  font-weight: 700 !important;
  border-radius: 999px !important;
  box-shadow: 0 4px 16px rgba(255,112,67,0.4) !important;
  height: 50px !important;
}

/* Preview Card */
.preview-card {
  position: relative;
  border-radius: 20px;
  background: rgba(255,255,255,0.97);
  border: 1.5px solid rgba(232,99,74,0.1);
  box-shadow: 0 4px 24px rgba(232,99,74,0.07);
  overflow: hidden;
}

.preview-card__accent-bar {
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: linear-gradient(90deg, #4A90D9, #6BA3E0);
}

.preview-title {
  margin: 0 0 16px;
  font-size: 0.95rem;
  font-weight: 800;
  color: #2B2420;
}

.preview-preview {
  border-radius: 12px;
  border: 1px dashed rgba(0,0,0,0.1);
  padding: 14px;
  background: rgba(255,255,255,0.7);
}

.preview-preview__title {
  font-size: 0.95rem;
  font-weight: 700;
  color: #2B2420;
  margin-bottom: 4px;
}

.preview-preview__sub {
  font-size: 0.76rem;
  color: rgba(43,36,32,0.5);
  margin-bottom: 8px;
}

.preview-tags {
  display: flex;
  gap: 4px;
  flex-wrap: wrap;
  margin-bottom: 12px;
}

.preview-tag {
  display: inline-flex;
  align-items: center;
  padding: 2px 8px;
  border-radius: 999px;
  border: 1px solid;
  font-size: 0.62rem;
  font-weight: 700;
}

.preview-tag--level {
  background: rgba(74,144,217,0.08);
  border-color: rgba(74,144,217,0.18);
  color: #4A90D9;
}

.preview-tag--custom {
  background: rgba(156,39,176,0.08);
  border-color: rgba(156,39,176,0.18);
  color: #9C27B0;
}

.preview-stats {
  display: flex;
  gap: 10px;
  align-items: center;
}

.preview-stat {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.preview-stat__val {
  font-size: 0.88rem;
  font-weight: 800;
  color: #2B2420;
}

.preview-stat__lbl {
  font-size: 0.62rem;
  color: rgba(43,36,32,0.5);
  font-weight: 600;
}

.preview-stat-div {
  width: 1px;
  height: 20px;
  background: rgba(43,36,32,0.12);
}

.preview-modules {
  margin-top: 12px;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.preview-module {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  border-radius: 8px;
  background: rgba(255,255,255,0.8);
  border: 1px solid rgba(0,0,0,0.04);
}

.preview-module__num {
  display: grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 6px;
  background: rgba(43,140,111,0.1);
  color: #2B8C6F;
  font-size: 0.68rem;
  font-weight: 800;
  flex-shrink: 0;
}

.preview-module__title {
  flex: 1;
  font-size: 0.76rem;
  font-weight: 600;
  color: #2B2420;
}

.preview-module__dur {
  font-size: 0.68rem;
  color: rgba(43,36,32,0.5);
  font-weight: 500;
}

.preview-empty {
  text-align: center;
  font-size: 0.82rem;
  color: rgba(43,36,32,0.4);
  padding: 20px 0;
}

/* Toast */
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

@media (max-width: 980px) {
  .preview-card { margin-top: 16px; }
}
</style>
