<template>
  <v-card class="uo-card" rounded="xl">
    <v-card-title class="uo-title">
      Evidence List
      <span class="sub">Supports uploading site evidence</span>
    </v-card-title>
    <v-card-text>
      <div v-if="items.length > 0" class="ev-list">
        <div v-for="ev in items" :key="ev.id" class="ev-item">
          <div class="row">
            <div class="type">{{ ev.type }}</div>
            <div class="name mono">{{ ev.name }}</div>
          </div>
          <div class="meta">
            <span>{{ ev.time }}</span>
            <span v-if="ev.note" aria-hidden="true" class="dot" />
            <span v-if="ev.note">{{ ev.note }}</span>
          </div>
        </div>
      </div>
      <div v-else class="empty">
        No evidence records yet. Recommend adding at least one site photo or SCADA screenshot.
      </div>

      <v-divider class="my-4" />

      <div class="form">
        <v-row dense>
          <v-col cols="12" md="3">
            <v-select
              v-model="draft.type"
              density="comfortable"
              hide-details
              :items="types"
              label="Evidence Type"
              variant="outlined"
            />
          </v-col>
          <v-col cols="12" md="5">
            <v-text-field
              v-model="draft.name"
              density="comfortable"
              hide-details
              label="Filename/Description"
              placeholder="e.g. site_photo_001.jpg"
              variant="outlined"
            />
          </v-col>
          <v-col cols="12" md="4">
            <v-text-field
              v-model="draft.note"
              density="comfortable"
              hide-details
              label="Note"
              placeholder="e.g. stable under load for 15 minutes"
              variant="outlined"
            />
          </v-col>
        </v-row>

        <div class="cta">
          <v-spacer />
          <v-btn
            class="uo-btn"
            color="warning"
            :disabled="adding || !draft.name.trim()"
            :loading="adding"
            variant="flat"
            @click="handleAdd"
          >
            <v-icon icon="mdi-paperclip" start />
            Add Evidence
          </v-btn>
        </div>
      </div>
    </v-card-text>
  </v-card>
</template>

<script setup>
  import { reactive, ref, watch } from 'vue'

  const props = defineProps({
    items: { type: Array, default: () => [] },
  })

  const emit = defineEmits(['add'])

  const adding = ref(false)

  function debounce (fn, delay = 600) {
    let timer = null
    return (...args) => {
      if (timer) return
      fn(...args)
      timer = setTimeout(() => {
        timer = null
      }, delay)
    }
  }

  const handleAdd = debounce(() => {
    if (adding.value) return
    const name = draft.name.trim()
    if (!name) return
    adding.value = true
    emit('add', { ...draft })
    draft.name = ''
    draft.note = ''
    setTimeout(() => {
      adding.value = false
    }, 400)
  })

  const types = ['Site Photo', 'SCADA Screenshot', 'Customer Callback Record', 'Repair Record', 'Voltage Test Record', 'Other']

  const draft = reactive({
    type: 'Site Photo',
    name: '',
    note: '',
  })

  watch(
    () => props.items,
    () => {
      // no-op; keep reactivity in template stable
    },
  )

  watch(
    () => draft.name,
    name => {
      // Trim accidental whitespace but keep typing smooth
      if (typeof name === 'string' && name.length > 0 && name.endsWith('  ')) {
        draft.name = name.trimEnd()
      }
    },
  )
</script>

<style scoped>
.uo-card {
  border: 1px solid rgba(255, 255, 255, 0.12);
  background: rgba(8, 12, 22, 0.66);
  backdrop-filter: blur(10px);
}

.uo-title {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-weight: 950;
  letter-spacing: -0.02em;
}

.sub {
  color: rgba(226, 232, 240, 0.72);
  font-weight: 650;
  font-size: 0.85rem;
}

.ev-list {
  display: grid;
  gap: 10px;
}

.ev-item {
  border: 1px solid rgba(255, 255, 255, 0.12);
  border-radius: 16px;
  padding: 10px 12px;
  background: rgba(10, 18, 33, 0.45);
}

.row {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-wrap: wrap;
}

.type {
  font-weight: 850;
  color: rgba(30, 227, 255, 0.92);
}

.mono {
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace;
  font-weight: 800;
}

.meta {
  margin-top: 6px;
  color: rgba(226, 232, 240, 0.72);
  font-size: 0.84rem;
  display: flex;
  gap: 8px;
  align-items: center;
  flex-wrap: wrap;
}

.dot {
  width: 4px;
  height: 4px;
  border-radius: 999px;
  background: rgba(226, 232, 240, 0.45);
}

.empty {
  color: rgba(226, 232, 240, 0.72);
  font-weight: 650;
  padding: 10px 2px;
}

.cta {
  margin-top: 12px;
  display: flex;
  align-items: center;
}

.uo-btn {
  border: 1px solid rgba(255, 255, 255, 0.12);
  font-weight: 800;
}
</style>
