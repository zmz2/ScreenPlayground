<template>
  <v-sheet class="pa-2 rounded-lg d-flex align-center flex-wrap gap-2 toolbar-sheet" color="surface">
    <v-btn
      class="btn-primary-toolbar"
      data-testid="code-editor-btn-run"
      prepend-icon="mdi-play"
      size="small"
      @click="$emit('run')"
    >
      Run
    </v-btn>
    <v-btn class="btn-ghost-toolbar" data-testid="code-editor-btn-save" prepend-icon="mdi-content-save" size="small" @click="$emit('save')">
      Save
    </v-btn>
    <v-btn class="btn-ghost-toolbar" data-testid="code-editor-btn-undo" prepend-icon="mdi-undo-variant" size="small" @click="$emit('undo')">
      Undo
    </v-btn>
    <v-btn class="btn-ghost-toolbar" data-testid="code-editor-btn-redo" prepend-icon="mdi-redo-variant" size="small" @click="$emit('redo')">
      Redo
    </v-btn>
    <v-btn class="btn-ghost-toolbar" data-testid="code-editor-btn-format" prepend-icon="mdi-format-paint" size="small" @click="$emit('format')">
      Format
    </v-btn>
    <v-btn class="btn-ghost-toolbar" data-testid="code-editor-btn-toggle-mode" prepend-icon="mdi-eye" size="small" @click="$emit('toggle-mode')">
      Mode: {{ mode }}
    </v-btn>
    <v-btn class="btn-ghost-toolbar" data-testid="code-editor-btn-clear-logs" prepend-icon="mdi-broom" size="small" @click="$emit('clear-logs')">
      Clear
    </v-btn>
    <v-spacer />
    <v-select
      data-testid="code-editor-select-language"
      density="comfortable"
      hide-details
      :items="languages"
      label="Language"
      :model-value="language"
      style="max-width: 14rem"
      variant="outlined"
      @update:model-value="$emit('set-language', $event)"
    />
  </v-sheet>
</template>

<script setup>
  defineProps({
    language: {
      type: String,
      default: 'python',
    },
    canRun: {
      type: Boolean,
      default: true,
    },
    languages: {
      type: Array,
      default: () => ['python', 'java', 'c', 'go'],
    },
    mode: {
      type: String,
      default: 'source',
    },
  })

  defineEmits(['run', 'save', 'undo', 'redo', 'format', 'set-language', 'toggle-mode', 'clear-logs'])
</script>

<style scoped>
.gap-2 {
  gap: 0.5rem;
}
.toolbar-sheet {
  border: 1px solid #e5e7eb;
}
:deep(.btn-primary-toolbar) {
  background: #3b82f6 !important;
  color: white !important;
  font-weight: 600;
}
:deep(.btn-primary-toolbar:hover) {
  background: #2563eb !important;
}
:deep(.btn-ghost-toolbar) {
  background: transparent !important;
  color: #64748b !important;
  font-weight: 500;
}
:deep(.btn-ghost-toolbar:hover) {
  color: #3b82f6 !important;
  background: rgba(59, 130, 246, 0.08) !important;
}
</style>
