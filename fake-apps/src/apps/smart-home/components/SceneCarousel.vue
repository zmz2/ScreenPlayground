<template>
  <section class="scene-strip">
    <article
      v-for="scene in scenes"
      :key="scene.id"
      class="scene-card"
      :class="{ active: scene.id === activeId }"
      :data-testid="`smart-scene-card-${scene.id}`"
    >
      <div>
        <p class="scene-highlight">{{ scene.highlight }}</p>
        <h3>{{ scene.name }}</h3>
        <p>{{ scene.mood }}</p>
      </div>
      <button class="scene-btn" type="button" @click="$emit('apply', scene.id)">Apply Scene</button>
    </article>
  </section>
</template>

<script setup>
  defineProps({
    scenes: {
      type: Array,
      default: () => [],
    },
    activeId: {
      type: String,
      default: '',
    },
  })

  defineEmits(['apply'])
</script>

<style scoped>
.scene-strip {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
}

.scene-card {
  border-radius: 24px;
  border: 1px solid rgba(31, 111, 95, 0.12);
  background: linear-gradient(180deg, rgba(247, 251, 249, 0.96), rgba(234, 244, 241, 0.96));
  padding: 18px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 16px;
  min-height: 190px;
}

.scene-card.active {
  border-color: rgba(31, 111, 95, 0.4);
  box-shadow: 0 18px 36px rgba(31, 111, 95, 0.14);
}

.scene-highlight {
  margin: 0 0 8px;
  font-size: 0.74rem;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: rgba(31, 78, 66, 0.64);
}

h3 {
  margin: 0;
  font-size: 1.12rem;
}

p {
  margin: 8px 0 0;
  line-height: 1.55;
  color: rgba(28, 44, 40, 0.76);
}

.scene-btn {
  border: 0;
  border-radius: 16px;
  padding: 12px 14px;
  cursor: pointer;
  background: #1f6f5f;
  color: #fff;
  font: inherit;
}
</style>
