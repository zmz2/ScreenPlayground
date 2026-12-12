<template>
  <teleport to="body">
    <div v-if="modelValue" class="modal-overlay" data-testid="city-form-modal" @click.self="handleClose">
      <section class="modal-panel">
        <header class="modal-head">
          <div>
            <p class="eyebrow">FIELD NOTE</p>
            <h2>{{ mode === 'edit' ? 'Edit this city fragment' : 'Add a new city fragment' }}</h2>
          </div>
          <button class="close-btn" data-testid="city-form-cancel" type="button" @click="handleClose">×</button>
        </header>

        <div class="grid two">
          <label>
            Place Name
            <input v-model="form.name" data-testid="city-form-name" placeholder="e.g.: Tide Bridge Coffee" type="text">
          </label>

          <label>
            Place Type
            <select v-model="form.typeId" data-testid="city-form-type">
              <option v-for="type in typeOptions" :key="type.id" :value="type.id">{{ type.emoji }} {{ type.name }}</option>
            </select>
          </label>
        </div>

        <div class="grid three">
          <label>
            Zone
            <select v-model="form.zoneId" data-testid="city-form-zone">
              <option v-for="zone in zoneOptions" :key="zone.id" :value="zone.id">{{ zone.mark }} {{ zone.name }}</option>
            </select>
          </label>

          <label>
            Record Date
            <input v-model="form.date" data-testid="city-form-date" type="date">
          </label>

          <label>
            Record Time
            <input v-model="form.time" data-testid="city-form-time" type="time">
          </label>
        </div>

        <div class="grid two">
          <label>
            Mood Tag
            <select v-model="form.mood" data-testid="city-form-mood">
              <option v-for="mood in moodOptions" :key="mood" :value="mood">{{ mood }}</option>
            </select>
          </label>

          <label>
            Assign to Route
            <select v-model="form.routeId" data-testid="city-form-route">
              <option value="">Not added to route</option>
              <option v-for="route in routeOptions" :key="route.id" :value="route.id">{{ route.title }}</option>
            </select>
          </label>
        </div>

        <section class="rating-row" data-testid="city-form-rating-row">
          <span>Rating</span>
          <div class="stars">
            <button
              v-for="star in 5"
              :key="star"
              class="star-btn"
              :class="{ active: star <= form.rating }"
              :data-testid="`city-form-rating-${star}`"
              type="button"
              @click="form.rating = star"
            >
              ★
            </button>
          </div>
        </section>

        <label>
          Comment
          <textarea
            v-model="form.comment"
            data-testid="city-form-comment"
            placeholder="Write your on-site impression, will sync to memory cards and insights later."
            rows="4"
          />
        </label>

        <section class="tags-block">
          <div class="tag-header">
            <p>Tag</p>
            <small>Tags will sync to affect place list filtering and insights.</small>
          </div>
          <div class="tag-grid" data-testid="city-form-tag-grid">
            <button
              v-for="(tag, index) in displayTags"
              :key="tag"
              class="tag-chip"
              :class="{ selected: form.tags.includes(tag) }"
              :data-testid="`city-form-tag-${index}`"
              type="button"
              @click="toggleTag(tag)"
            >
              {{ tag }}
            </button>
          </div>
          <div class="tag-add-row">
            <input
              v-model="newTag"
              data-testid="city-form-new-tag"
              placeholder="e.g.: Good for recharging after night ride"
              type="text"
              @keydown.enter.prevent="addCustomTag"
            >
            <button data-testid="city-form-add-tag" type="button" @click="addCustomTag">Add</button>
          </div>
        </section>

        <label class="switch-row">
          <span>Want to Visit Again</span>
          <input v-model="form.wantAgain" data-testid="city-form-want-again" type="checkbox">
          <strong>{{ form.wantAgain ? 'Want to go again' : 'This time is enough' }}</strong>
        </label>

        <p v-if="errorText" class="error-text" data-testid="city-form-error">{{ errorText }}</p>

        <footer class="footer-row">
          <button class="ghost-btn" data-testid="city-form-cancel-footer" type="button" @click="handleClose">Cancel</button>
          <button class="save-btn" data-testid="city-form-save" type="button" @click="submit">Save</button>
        </footer>
      </section>
    </div>
  </teleport>
</template>

<script setup>
  import { computed, reactive, ref, watch } from 'vue'

  const props = defineProps({
    modelValue: {
      type: Boolean,
      default: false,
    },
    mode: {
      type: String,
      default: 'add',
    },
    initialRecord: {
      type: Object,
      default: null,
    },
    typeOptions: {
      type: Array,
      default: () => [],
    },
    zoneOptions: {
      type: Array,
      default: () => [],
    },
    routeOptions: {
      type: Array,
      default: () => [],
    },
    moodOptions: {
      type: Array,
      default: () => [],
    },
    tagLibrary: {
      type: Array,
      default: () => [],
    },
  })

  const emit = defineEmits(['update:modelValue', 'save'])

  function todayKey () {
    const date = new Date()
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  function currentTime () {
    const date = new Date()
    return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`
  }

  function cleanTag (value) {
    return String(value || '').trim().replace(/\s+/g, ' ')
  }

  function uniqueTags (values = []) {
    const seen = new Set()
    const result = []
    for (const raw of values) {
      const next = cleanTag(raw)
      if (!next || seen.has(next)) continue
      seen.add(next)
      result.push(next)
    }
    return result
  }

  function parseTime (iso = '') {
    if (!iso) return currentTime()
    return String(iso).slice(11, 16) || currentTime()
  }

  const form = reactive({
    name: '',
    typeId: 'other',
    zoneId: '',
    date: todayKey(),
    time: currentTime(),
    mood: 'Stroll',
    routeId: '',
    rating: 4,
    comment: '',
    tags: [],
    wantAgain: true,
  })

  const newTag = ref('')
  const customTags = ref([])
  const errorText = ref('')

  const displayTags = computed(() => uniqueTags([...(props.tagLibrary || []), ...customTags.value, ...form.tags]))

  function resetForm () {
    const source = props.initialRecord || {}
    form.name = String(source.name || '')
    form.typeId = String(source.typeId || props.typeOptions?.[0]?.id || 'other')
    form.zoneId = String(source.zoneId || props.zoneOptions?.[0]?.id || '')
    form.date = String(source.date || todayKey())
    form.time = String(source.time || parseTime(source.visitedAt || ''))
    form.mood = String(source.mood || props.moodOptions?.[0] || 'Stroll')
    form.routeId = String(source.routeId || '')
    form.rating = Math.max(1, Math.min(5, Number(source.rating || 4)))
    form.comment = String(source.comment || '')
    form.tags = uniqueTags(source.tags || [])
    form.wantAgain = source.wantAgain === undefined ? true : Boolean(source.wantAgain)

    customTags.value = form.tags.filter(tag => !props.tagLibrary.includes(tag))
    newTag.value = ''
    errorText.value = ''
  }

  watch(
    () => [props.modelValue, props.initialRecord],
    ([visible]) => {
      if (visible) resetForm()
    },
    { immediate: true, deep: true },
  )

  function toggleTag (tag = '') {
    const value = cleanTag(tag)
    if (!value) return
    form.tags = form.tags.includes(value) ? form.tags.filter(item => item !== value) : uniqueTags([...form.tags, value])
  }

  function addCustomTag () {
    const value = cleanTag(newTag.value)
    if (!value) return
    customTags.value = uniqueTags([...customTags.value, value])
    form.tags = uniqueTags([...form.tags, value])
    newTag.value = ''
  }

  function handleClose () {
    emit('update:modelValue', false)
  }

  function submit () {
    const name = String(form.name || '').trim()
    if (!name) {
      errorText.value = 'Place name cannot be empty.'
      return
    }
    if (!form.zoneId) {
      errorText.value = 'Please select the zone.'
      return
    }

    emit('save', {
      name,
      typeId: form.typeId,
      zoneId: form.zoneId,
      date: form.date,
      time: form.time,
      mood: form.mood,
      routeId: form.routeId,
      rating: Math.max(1, Math.min(5, Number(form.rating || 4))),
      comment: String(form.comment || '').trim(),
      tags: uniqueTags(form.tags),
      wantAgain: Boolean(form.wantAgain),
    })
  }
</script>

<style scoped>
.modal-overlay {
  position: fixed;
  inset: 0;
  z-index: 999;
  display: grid;
  place-items: center;
  padding: 24px 16px calc(152px + env(safe-area-inset-bottom));
  background: rgba(17, 22, 31, 0.56);
  backdrop-filter: blur(4px);
}

.modal-panel {
  width: min(860px, 100%);
  max-height: calc(100vh - 200px - env(safe-area-inset-bottom));
  overflow: auto;
  border-radius: 28px;
  padding: 20px;
  color: #3a2d25;
  background: linear-gradient(180deg, #fdf8f1 0%, #f7efe4 100%);
  box-shadow: 0 24px 48px rgba(24, 23, 28, 0.22);
}

.modal-head,
.grid,
.tag-header,
.footer-row,
.switch-row,
.tag-add-row,
.rating-row {
  display: flex;
}

.modal-head,
.tag-header,
.footer-row,
.switch-row,
.rating-row {
  justify-content: space-between;
  gap: 12px;
  align-items: center;
}

.modal-head h2,
.tag-header p {
  margin: 0;
}

.eyebrow {
  margin: 0 0 6px;
  font-size: 11px;
  letter-spacing: 0.18em;
  text-transform: uppercase;
  color: #936f54;
}

.close-btn,
.ghost-btn,
.save-btn,
.tag-chip,
.tag-add-row button,
.star-btn {
  border: none;
  cursor: pointer;
}

.close-btn {
  width: 38px;
  height: 38px;
  border-radius: 999px;
  color: #6b4d3a;
  background: rgba(148, 110, 84, 0.12);
}

.grid {
  gap: 12px;
  margin-top: 14px;
}

.grid.two > label {
  flex: 1;
}

.grid.three {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
}

label {
  display: grid;
  gap: 8px;
  font-size: 0.95rem;
  color: #5a4538;
}

input,
select,
textarea {
  width: 100%;
  border: 1px solid rgba(143, 109, 84, 0.18);
  border-radius: 16px;
  padding: 12px 14px;
  font: inherit;
  color: #3a2d25;
  background: rgba(255, 255, 255, 0.82);
}

textarea {
  resize: vertical;
}

.rating-row {
  margin-top: 18px;
}

.stars {
  display: flex;
  gap: 8px;
}

.star-btn {
  width: 38px;
  height: 38px;
  border-radius: 14px;
  font-size: 18px;
  color: #c7a48a;
  background: rgba(211, 184, 162, 0.18);
}

.star-btn.active {
  color: #fff6ea;
  background: linear-gradient(135deg, #d88c5a, #b56a46);
}

.tags-block {
  margin-top: 16px;
}

.tag-header small {
  color: #846858;
}

.tag-grid {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
}

.tag-chip {
  border-radius: 999px;
  padding: 8px 12px;
  color: #6c5344;
  background: rgba(158, 120, 91, 0.12);
}

.tag-chip.selected {
  color: #fff7ee;
  background: #8d5a3f;
}

.tag-add-row {
  gap: 10px;
  margin-top: 12px;
}

.tag-add-row button,
.ghost-btn,
.save-btn {
  border-radius: 999px;
  padding: 10px 16px;
  font-weight: 600;
}

.tag-add-row button,
.save-btn {
  color: #fff7ee;
  background: linear-gradient(135deg, #cb7d50, #9d5a3d);
}

.ghost-btn {
  color: #6b4d3a;
  background: rgba(148, 110, 84, 0.12);
}

.footer-row {
  margin-top: 18px;
  position: sticky;
  bottom: -20px;
  z-index: 2;
  padding-top: 12px;
  padding-bottom: 6px;
  background: linear-gradient(180deg, rgba(247, 239, 228, 0), rgba(247, 239, 228, 0.94) 22%, rgba(247, 239, 228, 1) 100%);
}

.error-text {
  margin: 12px 0 0;
  color: #a64040;
}

@media (max-width: 720px) {
  .grid.three {
    grid-template-columns: 1fr;
  }

  .footer-row,
  .switch-row,
  .tag-add-row,
  .rating-row,
  .modal-head {
    flex-direction: column;
    align-items: stretch;
  }
}
</style>
