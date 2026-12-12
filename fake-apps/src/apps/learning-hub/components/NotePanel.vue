<template>
  <section class="note-panel">
    <header class="note-panel__header">
      <div>
        <p class="note-panel__eyebrow">Learning Notes</p>
        <h3>Capture key insights from each module</h3>
      </div>
      <button class="note-panel__save" data-testid="learning-note-save" type="button" @click="save">Save Note</button>
    </header>
    <textarea v-model="note" class="note-panel__input" placeholder="Write down key concepts, common mistakes, or next steps..." />
  </section>
</template>

<script setup>
  import { ref, watch } from 'vue'

  const props = defineProps({
    value: {
      type: String,
      default: '',
    },
  })

  const emit = defineEmits(['save'])
  const note = ref(props.value)

  watch(
    () => props.value,
    value => {
      note.value = value
    },
  )

  const save = () => emit('save', note.value)
</script>

<style scoped>
.note-panel {
  display: grid;
  gap: 14px;
  padding: 18px;
  border-radius: 24px;
  background: rgba(255, 250, 240, 0.9);
  border: 1px solid rgba(20, 64, 48, 0.08);
}

.note-panel__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.note-panel__eyebrow {
  margin: 0 0 4px;
  font-size: 12px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: rgba(23, 53, 45, 0.6);
}

.note-panel__header h3 {
  margin: 0;
  font-size: 18px;
  color: #17352d;
}

.note-panel__save {
  border: none;
  border-radius: 999px;
  padding: 10px 14px;
  background: rgba(24, 63, 52, 0.1);
  color: #17352d;
  font-weight: 700;
  cursor: pointer;
}

.note-panel__input {
  min-height: 180px;
  padding: 14px 16px;
  border-radius: 20px;
  border: 1px solid rgba(20, 64, 48, 0.12);
  background: rgba(255, 255, 255, 0.92);
  color: #17352d;
  resize: vertical;
  font: inherit;
}

@media (max-width: 720px) {
  .note-panel__header {
    flex-direction: column;
    align-items: flex-start;
  }
}
</style>
