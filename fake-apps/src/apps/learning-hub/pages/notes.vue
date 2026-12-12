<template>
  <v-container class="notes-page" data-testid="learning-notes-page" fluid>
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
          <span class="breadcrumb-current">My Notes</span>
        </div>
        <h1 class="page-title">Study Notes</h1>
        <p class="page-subtitle">Capture key points from every lesson</p>
      </div>
      <div class="d-flex ga-2 nav-btns">
        <v-btn variant="text" @click="router.push('/apps/learning-hub')">Today's Learning</v-btn>
        <v-btn variant="text" @click="router.push('/apps/learning-hub/history')">Learning History</v-btn>
      </div>
    </v-row>

    <div class="notes-stats">
      <div class="notes-stat">
        <svg class="notes-stat__icon" fill="none" viewBox="0 0 20 20"><path d="M4 4h12v9l-3 3H4V4z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5" /><path
          d="M13 13v-3h3"
          stroke="currentColor"
          stroke-linecap="round"
          stroke-linejoin="round"
          stroke-width="1.5"
        /></svg>
        <div>
          <span class="notes-stat__val">{{ totalNotesCount }}</span>
          <span class="notes-stat__lbl">Total Notes</span>
        </div>
      </div>
      <div class="notes-stat">
        <svg class="notes-stat__icon" fill="none" viewBox="0 0 20 20"><rect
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
        <div>
          <span class="notes-stat__val">{{ activeCoursesCount }}</span>
          <span class="notes-stat__lbl">Courses with Notes</span>
        </div>
      </div>
      <div class="notes-stat">
        <svg class="notes-stat__icon" fill="none" viewBox="0 0 20 20"><path d="M10 2L12.4 7.3L18 8.2L14 12.3L14.9 18L10 15.3L5.1 18L6 12.3L2 8.2L7.6 7.3L10 2Z" fill="#F5A623" /></svg>
        <div>
          <span class="notes-stat__val">{{ totalHighlights }}</span>
          <span class="notes-stat__lbl">Highlights</span>
        </div>
      </div>
    </div>

    <v-row class="mt-4" dense>
      <v-col cols="12" lg="4">
        <v-card class="new-note-card" elevation="0">
          <div class="new-note-card__accent" />
          <div class="new-note-card__header">
            <svg fill="none" viewBox="0 0 20 20"><path d="M4 4h12v9l-3 3H4V4z" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5" /><path
              d="M13 13v-3h3"
              stroke="currentColor"
              stroke-linecap="round"
              stroke-linejoin="round"
              stroke-width="1.5"
            /></svg>
            <span>Add Note</span>
          </div>
          <v-card-text class="pa-4">
            <v-select
              v-model="noteCourse"
              density="compact"
              hide-details
              item-title="title"
              item-value="id"
              :items="courseOptions"
              label="Select Course"
              variant="outlined"
            />
            <v-select
              v-model="noteModule"
              class="mt-3"
              density="compact"
              hide-details
              item-title="title"
              item-value="id"
              :items="moduleOptions"
              label="Select Module"
              variant="outlined"
            />
            <v-textarea
              v-model="noteContent"
              class="mt-3"
              density="comfortable"
              hide-details
              placeholder="Record key points, common mistakes, or insights from this lesson..."
              rows="5"
              variant="outlined"
            />
            <div class="note-tags mt-3">
              <v-chip
                v-for="tag in noteTags"
                :key="tag"
                class="mr-1 mb-1"
                :color="noteSelectedTags.includes(tag) ? 'primary' : ''"
                size="x-small"
                :variant="noteSelectedTags.includes(tag) ? 'flat' : 'outlined'"
                @click="toggleNoteTag(tag)"
              >{{ tag }}</v-chip>
            </div>
            <v-btn
              block
              class="btn-save-note mt-3"
              color="primary"
              :disabled="!noteCourse || !noteModule || !noteContent.trim() || savingNote"
              :loading="savingNote"
              variant="flat"
              @click="handleSaveNote"
            >
              {{ savingNote ? 'Saving...' : 'Save Note' }}
            </v-btn>
          </v-card-text>
        </v-card>
      </v-col>

      <v-col cols="12" lg="8">
        <div class="notes-list-header">
          <div class="notes-list__title">
            <svg fill="none" viewBox="0 0 20 20"><circle
              cx="10"
              cy="10"
              r="7"
              stroke="currentColor"
              stroke-width="1.5"
            /><path d="M10 5.5v4.5l2.5 1.5" stroke="currentColor" stroke-linecap="round" stroke-width="1.5" /></svg>
            <span>Notes List</span>
          </div>
          <div class="notes-list__filter">
            <v-btn-toggle
              v-model="filterType"
              density="comfortable"
              mandatory
              rounded="lg"
              size="x-small"
            >
              <v-btn value="all">All</v-btn>
              <v-btn value="recent">Recent</v-btn>
            </v-btn-toggle>
          </div>
        </div>

        <div class="notes-list">
          <div v-for="note in filteredNotes" :key="note.id" class="note-item">
            <div class="note-item__header">
              <div class="note-item__meta">
                <span class="note-item__course">{{ note.courseTitle }}</span>
                <span class="note-item__sep">·</span>
                <span class="note-item__module">{{ note.moduleTitle }}</span>
              </div>
              <span class="note-item__time">{{ formatTime(note.createdAt) }}</span>
            </div>
            <p class="note-item__content">{{ note.content }}</p>
            <div class="note-item__footer">
              <div class="note-item__tags">
                <span v-for="tag in note.tags" :key="tag" class="note-tag">{{ tag }}</span>
              </div>
              <div class="note-item__actions">
                <button class="note-action-btn" @click="highlightNote(note.id)">
                  <svg fill="none" viewBox="0 0 14 14"><path d="M7 1L8.8 5.1L13 5.7L10 8.9L10.8 13L7 11L3.2 13L4 8.9L1 5.7L5.2 5.1L7 1Z" fill="currentColor" /></svg>
                  Highlight
                </button>
                <button class="note-action-btn note-action-btn--delete" @click="deleteNote(note.id)">
                  <svg fill="none" viewBox="0 0 14 14"><path
                    d="M3 3h8l-1 9H4L3 3zM1 3h12M6 5v4M8 5v4"
                    stroke="currentColor"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="1.2"
                  /></svg>
                  Delete
                </button>
              </div>
            </div>
          </div>

          <div v-if="filteredNotes.length === 0" class="notes-empty">
            <svg class="notes-empty__art" fill="none" viewBox="0 0 80 80">
              <circle
                cx="40"
                cy="40"
                fill="rgba(232,99,74,0.06)"
                r="36"
                stroke="rgba(232,99,74,0.15)"
                stroke-width="2"
              />
              <path d="M28 30h24M28 40h18M28 50h12" stroke="rgba(232,99,74,0.3)" stroke-linecap="round" stroke-width="3" />
            </svg>
            <p class="notes-empty__title">No notes yet</p>
            <p class="notes-empty__sub">Select a course and module on the left to start recording your learning points</p>
          </div>
        </div>
      </v-col>
    </v-row>

    <transition name="toast-fade">
      <aside v-if="toastText" class="toast">
        <svg fill="none" height="16" viewBox="0 0 24 24" width="16"><path d="M12 6v6l4 2m4-4a9 9 0 11-18 0 9 9 0 0118 0z" stroke="currentColor" stroke-linecap="round" stroke-width="2" /></svg>
        {{ toastText }}
      </aside>
    </transition>
  </v-container>
</template>

<script setup>
  import { computed, onMounted, ref, watch } from 'vue'
  import { useRouter } from 'vue-router'
  import { useLearningHubStore } from '@/apps/learning-hub/stores/learningHub'

  const store = useLearningHubStore()
  const router = useRouter()

  const toastText = ref('')
  let toastTimer = null
  const savingNote = ref(false)
  const noteCourse = ref('')
  const noteModule = ref('')
  const noteContent = ref('')
  const noteTags = ref(['Key Point', 'Common Mistake', 'Summary', 'Inspiration', 'To Review'])
  const noteSelectedTags = ref([])
  const filterType = ref('all')

  function showToast (message, duration = 2500) {
    if (toastTimer) clearTimeout(toastTimer)
    toastText.value = message
    toastTimer = setTimeout(() => {
      toastText.value = ''
    }, duration)
  }

  const courseOptions = computed(() => (store.courses || []).map(c => ({ id: c.id, title: c.title })))
  const selectedCourse = computed(() => store.courses?.find(c => c.id === noteCourse.value))
  const moduleOptions = computed(() => (selectedCourse.value?.modules || []).map(m => ({ id: m.id, title: m.title })))

  const allNotes = computed(() => store.myNotes || [])
  const totalNotesCount = computed(() => allNotes.value.length)
  const activeCoursesCount = computed(() => new Set(allNotes.value.map(n => n.courseId)).size)
  const totalHighlights = computed(() => allNotes.value.filter(n => n.highlighted).length)

  const filteredNotes = computed(() => {
    const sorted = [...allNotes.value].sort((a, b) => b.createdAt - a.createdAt)
    if (filterType.value === 'recent') return sorted.slice(0, 10)
    return sorted
  })

  watch(noteCourse, () => {
    noteModule.value = ''
  })

  function toggleNoteTag (tag) {
    const idx = noteSelectedTags.value.indexOf(tag)
    if (idx === -1) noteSelectedTags.value.push(tag)
    else noteSelectedTags.value.splice(idx, 1)
  }

  function handleSaveNote () {
    if (!noteCourse.value || !noteModule.value || !noteContent.value.trim() || savingNote.value) return
    savingNote.value = true
    store.addMyNote({ courseId: noteCourse.value, moduleId: noteModule.value, content: noteContent.value.trim(), tags: [...noteSelectedTags.value] })
    setTimeout(() => {
      savingNote.value = false
      noteContent.value = ''
      noteSelectedTags.value = []
    }, 400)
  }

  function highlightNote (noteId) {
    store.toggleNoteHighlight(noteId)
  }

  function deleteNote (noteId) {
    store.deleteMyNote(noteId)
    showToast('Note deleted')
  }

  function formatTime (ts) {
    if (!ts) return ''
    return new Date(ts).toLocaleString('en-US', { hour12: false, month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
  }

  onMounted(async () => {
    await store.prepareEntry()
  })
</script>

<style scoped>
.notes-page { position: relative; max-width: 1240px; margin: 0 auto; padding: 18px 14px 24px; background: radial-gradient(circle at 95% 5%, rgba(156,39,176,0.06) 0%, transparent 40%), radial-gradient(circle at 5% 90%, rgba(74,144,217,0.05) 0%, transparent 35%), linear-gradient(180deg, #FFF9F6 0%, #FFFCF9 50%, #F7F4F0 100%); min-height: 100vh; overflow: hidden; }
.bg-grid { position: fixed; inset: 0; pointer-events: none; z-index: 0; background-image: linear-gradient(rgba(156,39,176,0.02) 1px, transparent 1px), linear-gradient(90deg, rgba(156,39,176,0.02) 1px, transparent 1px); background-size: 40px 40px; mask-image: radial-gradient(ellipse at center, black 0%, transparent 70%); -webkit-mask-image: radial-gradient(ellipse at center, black 0%, transparent 70%); }
.bg-orb { position: fixed; border-radius: 50%; pointer-events: none; z-index: 0; }
.bg-orb--1 { top: -80px; right: -80px; width: 320px; height: 320px; background: radial-gradient(circle, rgba(156,39,176,0.06) 0%, transparent 70%); }
.bg-orb--2 { bottom: 40px; left: -60px; width: 240px; height: 240px; background: radial-gradient(circle, rgba(74,144,217,0.05) 0%, transparent 70%); }
.page-hero { position: relative; z-index: 1; }
.breadcrumb { display: flex; align-items: center; gap: 6px; margin-bottom: 8px; }
.breadcrumb-link { background: none; border: none; padding: 0; font-size: 0.78rem; color: rgba(156,39,176,0.7); font-weight: 600; cursor: pointer; transition: color 0.15s; }
.breadcrumb-link:hover { color: #9C27B0; }
.breadcrumb-sep { width: 12px; height: 12px; color: rgba(43,36,32,0.3); }
.breadcrumb-current { font-size: 0.78rem; color: rgba(43,36,32,0.5); font-weight: 500; }
.page-title { margin: 4px 0 0; font-size: 1.85rem; font-weight: 900; color: #2B2420; letter-spacing: -0.02em; }
.page-subtitle { margin: 6px 0 0; font-size: 0.82rem; color: rgba(43,36,32,0.5); }
.nav-btns { flex-shrink: 0; position: relative; z-index: 1; }

.notes-stats { display: flex; gap: 14px; margin-bottom: 20px; position: relative; z-index: 1; animation: slide-in 0.4s ease-out both; }
@keyframes slide-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: translateY(0); } }
.notes-stat { display: flex; align-items: center; gap: 10px; padding: 12px 16px; border-radius: 16px; background: rgba(255,255,255,0.97); border: 1px solid rgba(232,99,74,0.08); box-shadow: 0 4px 20px rgba(232,99,74,0.07); }
.notes-stat__icon { width: 20px; height: 20px; flex-shrink: 0; }
.notes-stat__val { display: block; font-size: 1.2rem; font-weight: 900; color: #2B2420; line-height: 1; }
.notes-stat__lbl { display: block; font-size: 0.7rem; color: rgba(43,36,32,0.5); margin-top: 2px; }

.new-note-card { position: relative; border-radius: 20px; background: rgba(255,255,255,0.97); border: 1.5px solid rgba(232,99,74,0.1); box-shadow: 0 4px 24px rgba(232,99,74,0.07); overflow: hidden; }
.new-note-card__accent { position: absolute; top: 0; left: 0; right: 0; height: 3px; background: linear-gradient(90deg, #9C27B0, #E8634A, #F5A623); }
.new-note-card__header { display: flex; align-items: center; gap: 8px; padding: 16px 20px 0; font-size: 1rem; font-weight: 800; color: #2B2420; }
.new-note-card__header svg { width: 18px; height: 18px; color: #9C27B0; }
.note-tags { display: flex; flex-wrap: wrap; }
.btn-save-note { border-radius: 999px !important; font-weight: 700 !important; }

.notes-list-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px; position: relative; z-index: 1; }
.notes-list__title { display: flex; align-items: center; gap: 8px; font-size: 1rem; font-weight: 800; color: #2B2420; }
.notes-list__title svg { width: 18px; height: 18px; color: #4A90D9; }

.notes-list { display: flex; flex-direction: column; gap: 10px; }
.note-item { padding: 16px; border-radius: 16px; background: rgba(255,255,255,0.97); border: 1.5px solid rgba(0,0,0,0.06); box-shadow: 0 2px 12px rgba(0,0,0,0.04); transition: transform 0.15s, box-shadow 0.15s; }
.note-item:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0,0,0,0.08); }
.note-item__header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
.note-item__meta { display: flex; align-items: center; gap: 4px; font-size: 0.78rem; }
.note-item__course { font-weight: 700; color: #2B2420; }
.note-item__sep { color: rgba(43,36,32,0.3); }
.note-item__module { color: rgba(43,36,32,0.5); }
.note-item__time { font-size: 0.68rem; color: rgba(43,36,32,0.4); }
.note-item__content { margin: 0 0 10px; font-size: 0.88rem; color: #2B2420; line-height: 1.6; }
.note-item__footer { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.note-item__tags { display: flex; gap: 4px; flex-wrap: wrap; }
.note-tag { padding: 2px 8px; border-radius: 999px; font-size: 0.62rem; font-weight: 600; background: rgba(232,99,74,0.08); color: #E8634A; border: 1px solid rgba(232,99,74,0.15); }
.note-item__actions { display: flex; gap: 8px; }
.note-action-btn { display: flex; align-items: center; gap: 3px; border: none; background: none; padding: 4px 8px; border-radius: 8px; font-size: 0.72rem; color: rgba(43,36,32,0.5); cursor: pointer; transition: background 0.15s; }
.note-action-btn svg { width: 12px; height: 12px; }
.note-action-btn:hover { background: rgba(0,0,0,0.05); }
.note-action-btn--delete { color: #E8634A; }
.note-action-btn--delete:hover { background: rgba(232,99,74,0.1); }

.notes-empty { display: flex; flex-direction: column; align-items: center; padding: 40px 20px; background: rgba(255,255,255,0.7); border-radius: 16px; border: 1px dashed rgba(232,99,74,0.2); }
.notes-empty__art { width: 64px; height: 64px; margin-bottom: 12px; }
.notes-empty__title { margin: 0 0 4px; font-size: 0.95rem; font-weight: 700; color: rgba(43,36,32,0.6); }
.notes-empty__sub { margin: 0; font-size: 0.8rem; color: rgba(43,36,32,0.4); text-align: center; }

.toast { position: fixed; bottom: 24px; left: 50%; transform: translateX(-50%); background: linear-gradient(135deg, #9C27B0, #BA68C8); color: white; padding: 12px 20px; border-radius: 10px; font-size: 14px; font-weight: 500; display: flex; align-items: center; gap: 8px; box-shadow: 0 4px 16px rgba(156, 39, 176, 0.4); z-index: 9999; }
.toast-fade-enter-active, .toast-fade-leave-active { transition: opacity 0.25s ease, transform 0.25s ease; }
.toast-fade-enter-from, .toast-fade-leave-to { opacity: 0; transform: translateX(-50%) translateY(10px); }
</style>
