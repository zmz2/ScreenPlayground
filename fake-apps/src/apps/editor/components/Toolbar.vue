<template>
  <v-sheet class="pa-2 rounded-lg d-flex align-center flex-wrap gap-2" color="surface">
    <v-btn prepend-icon="mdi-format-header-2" size="small" variant="text" @click="$emit('add-heading', 2)">
      Heading
    </v-btn>
    <v-btn prepend-icon="mdi-format-list-bulleted" size="small" variant="text" @click="$emit('insert-list')">
      List
    </v-btn>
    <v-btn prepend-icon="mdi-checkbox-marked-outline" size="small" variant="text" @click="$emit('insert-todo')">
      Todo
    </v-btn>
    <v-btn prepend-icon="mdi-code-tags" size="small" variant="text" @click="$emit('insert-code')">
      Code Block
    </v-btn>
    <v-btn prepend-icon="mdi-table" size="small" variant="text" @click="$emit('insert-table')">
      Table
    </v-btn>
    <v-btn prepend-icon="mdi-link-variant" size="small" variant="text" @click="$emit('insert-link')">
      Link
    </v-btn>
    <v-btn prepend-icon="mdi-image-outline" size="small" variant="text" @click="$emit('insert-image')">
      Image
    </v-btn>
    <v-divider class="mx-2" vertical />
    <v-btn prepend-icon="mdi-format-bold" size="small" variant="text" @click="$emit('format', 'bold')">
      Bold
    </v-btn>
    <v-btn prepend-icon="mdi-format-italic" size="small" variant="text" @click="$emit('format', 'italic')">
      Italic
    </v-btn>
    <v-btn prepend-icon="mdi-code-braces" size="small" variant="text" @click="$emit('format', 'code')">
      Inline Code
    </v-btn>
    <v-divider class="mx-2" vertical />
    <v-btn prepend-icon="mdi-undo-variant" size="small" variant="text" @click="$emit('undo')">
      Undo
    </v-btn>
    <v-btn prepend-icon="mdi-redo-variant" size="small" variant="text" @click="$emit('redo')">
      Redo
    </v-btn>
    <v-btn
      :color="dirty ? 'primary' : undefined"
      :loading="saving"
      prepend-icon="mdi-content-save"
      size="small"
      variant="tonal"
      @click="$emit('save')"
    >
      Save
    </v-btn>
    <v-spacer />
    <v-btn
      :color="mode === 'preview' ? 'primary' : ''"
      prepend-icon="mdi-eye-outline"
      size="small"
      variant="text"
      @click="$emit('set-mode', 'preview')"
    >
      Preview
    </v-btn>
    <v-btn
      :color="mode === 'source' ? 'primary' : ''"
      prepend-icon="mdi-code-braces-box"
      size="small"
      variant="text"
      @click="$emit('set-mode', 'source')"
    >
      Source View
    </v-btn>
  </v-sheet>
</template>

<script setup>
  defineProps({
    mode: {
      type: String,
      default: 'source',
    },
    saving: Boolean,
    dirty: Boolean,
  })

  defineEmits([
    'add-heading',
    'insert-list',
    'insert-todo',
    'insert-code',
    'insert-table',
    'insert-link',
    'insert-image',
    'format',
    'undo',
    'redo',
    'save',
    'set-mode',
  ])
</script>

<style scoped>
.gap-2 {
  gap: 8px;
}
</style>
