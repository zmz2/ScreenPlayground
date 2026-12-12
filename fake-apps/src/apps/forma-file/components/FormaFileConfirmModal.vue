<template>
  <section v-if="visible" class="modal-mask" data-testid="alley-confirm-modal">
    <article class="confirm-panel">
      <h3>{{ title }}</h3>
      <p>{{ message }}</p>
      <div class="actions">
        <button data-testid="alley-confirm-ok" type="button" @click="$emit('confirm')">Confirm</button>
        <button class="ghost" data-testid="alley-confirm-cancel" type="button" @click="$emit('cancel')">Cancel</button>
      </div>
    </article>
  </section>
</template>

<script setup>
  defineProps({
    visible: {
      type: Boolean,
      default: false,
    },
    title: {
      type: String,
      default: 'Confirm',
    },
    message: {
      type: String,
      default: '',
    },
  })

  defineEmits(['confirm', 'cancel'])
</script>

<style scoped>
.modal-mask {
  position: fixed;
  inset: 0;
  background: rgba(14, 22, 32, 0.5);
  z-index: 60;
  display: grid;
  place-items: center;
  padding: 16px;
  backdrop-filter: blur(4px);
}

.confirm-panel {
  width: min(440px, 100%);
  border-radius: 14px;
  border: 1px solid #d6dfe8;
  background: #ffffff;
  box-shadow: 0 20px 40px rgba(10, 30, 50, 0.3);
  padding: 18px;
  display: grid;
  gap: 12px;
}

h3 {
  margin: 0;
  font-size: 18px;
  color: #1a2b3d;
  font-weight: 700;
}

p {
  margin: 0;
  color: #4a5b72;
  font-size: 14px;
  line-height: 1.6;
}

.actions {
  display: flex;
  gap: 10px;
  margin-top: 4px;
}

button {
  height: 44px;
  padding: 0 20px;
  border-radius: 10px;
  border: 1px solid #0d9488;
  background: linear-gradient(135deg, #0d9488, #0f766e);
  color: #ffffff;
  font-size: 14px;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  position: relative;
  overflow: hidden;
}

button::after {
  content: '';
  position: absolute;
  inset: 0;
  background: linear-gradient(135deg, rgba(255,255,255,0.15), transparent);
  opacity: 0;
  transition: opacity 0.25s ease;
}

button:focus-visible {
  outline: 2.5px solid #0d9488;
  outline-offset: 2px;
  box-shadow: 0 0 0 4px rgba(13, 148, 136, 0.15);
}

button:hover {
  background: linear-gradient(135deg, #14b8a6, #0d9488);
  box-shadow: 0 4px 16px rgba(13, 148, 136, 0.3);
  transform: translateY(-2px);
}

button:hover::after {
  opacity: 1;
}

button:active {
  transform: scale(0.97);
}

.ghost {
  border-color: #99f6e4;
  background: #ffffff;
  color: #0d9488;
}

.ghost:hover {
  background: #f0fdfb;
  border-color: #5eead4;
}
</style>
